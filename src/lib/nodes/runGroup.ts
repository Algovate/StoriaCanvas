/**
 * runGroup — 批量执行组内生成节点
 *
 * 1. 对组内节点做拓扑排序（基于 connections DAG）
 * 2. 每一层级内节点并行执行
 * 3. 每个节点完成后通过 syncTargetFromSource 传播到下游节点
 * 4. 支持取消、跳过已完成、错误隔离
 */

import { CanvasItem, Connection } from '@/types';
import { syncTargetFromSource } from '@/lib/canvas/connectionSync';
import { executeNode, UpdateItemFn } from './nodeExecutors';
import { getItemStatus, getItemPrompt } from '@/lib/canvas/canvasItemHelpers';

// ---------------------------------------------------------------------------
// Constants & Types
// ---------------------------------------------------------------------------

const GEN_NODE_TYPES = new Set<CanvasItem['type']>(['text-gen', 'image-gen', 'video-gen']);

export interface RunGroupProgress {
    total: number;
    completed: number;
    running: number;
    failed: number;
    skipped: number;
    activeNodeIds: string[];
    label: string;
}

export interface RunGroupHandle {
    promise: Promise<void>;
    cancel: () => void;
}

export type { UpdateItemFn };

type OnProgressFn = (progress: RunGroupProgress) => void;

export interface RunGroupOptions {
    forceRerun?: boolean;
    onProgress?: OnProgressFn;
    onNodeCompleted?: (item: CanvasItem) => void;
}

// ---------------------------------------------------------------------------
// Topological sort
// ---------------------------------------------------------------------------

/**
 * Returns nodes in execution layers (each layer can run in parallel).
 * Only connections where BOTH endpoints are in the group are considered.
 */
export function topoSortGroupNodes(
    groupItemIds: string[],
    connections: Connection[],
): string[][] {
    const idSet = new Set(groupItemIds);
    const intraConns = connections.filter(c => idSet.has(c.sourceId) && idSet.has(c.targetId));

    const inDegree = new Map<string, number>();
    const adj = new Map<string, string[]>();
    for (const id of groupItemIds) {
        inDegree.set(id, 0);
        adj.set(id, []);
    }
    for (const c of intraConns) {
        adj.get(c.sourceId)!.push(c.targetId);
        inDegree.set(c.targetId, (inDegree.get(c.targetId) || 0) + 1);
    }

    const layers: string[][] = [];
    let queue = groupItemIds.filter(id => inDegree.get(id) === 0);

    while (queue.length > 0) {
        layers.push([...queue]);
        const nextQueue: string[] = [];
        for (const id of queue) {
            for (const neighbor of adj.get(id) || []) {
                const deg = (inDegree.get(neighbor) || 1) - 1;
                inDegree.set(neighbor, deg);
                if (deg === 0) nextQueue.push(neighbor);
            }
        }
        queue = nextQueue;
    }

    return layers;
}

// ---------------------------------------------------------------------------
// Graph helpers
// ---------------------------------------------------------------------------

function buildUpstreamMap(nodeIds: string[], connections: Connection[]): Map<string, Set<string>> {
    const upstream = new Map<string, Set<string>>();
    for (const id of nodeIds) upstream.set(id, new Set());
    for (const c of connections) upstream.get(c.targetId)?.add(c.sourceId);
    return upstream;
}

function hasFailedUpstream(
    nodeId: string,
    upstreamOf: Map<string, Set<string>>,
    failedNodeIds: Set<string>,
): boolean {
    const visited = new Set<string>();
    const stack = [nodeId];
    while (stack.length > 0) {
        const cur = stack.pop()!;
        if (visited.has(cur)) continue;
        visited.add(cur);
        for (const up of Array.from(upstreamOf.get(cur) || [])) {
            if (failedNodeIds.has(up)) return true;
            stack.push(up);
        }
    }
    return false;
}

// ---------------------------------------------------------------------------
// Result propagation
// ---------------------------------------------------------------------------

function propagateResults(
    sourceNodeId: string,
    intraConns: Connection[],
    getLatestItems: () => CanvasItem[],
    updateItem: UpdateItemFn,
): void {
    const latestItems = getLatestItems();
    const sourceNode = latestItems.find(i => i.id === sourceNodeId);
    if (!sourceNode) return;

    for (const conn of intraConns.filter(c => c.sourceId === sourceNodeId)) {
        const target = latestItems.find(i => i.id === conn.targetId);
        if (!target) continue;

        const synced = syncTargetFromSource(target, sourceNode, conn.targetPort || 'input');
        const updates: Partial<CanvasItem> = {};
        for (const key of Object.keys(synced) as (keyof CanvasItem)[]) {
            if (synced[key] !== target[key]) {
                (updates as Record<string, unknown>)[key] = synced[key];
            }
        }
        if (Object.keys(updates).length > 0) {
            updateItem(conn.targetId, updates);
        }
    }
}

// ---------------------------------------------------------------------------
// Main orchestrator
// ---------------------------------------------------------------------------

export function runGroup(
    groupItems: CanvasItem[],
    allConnections: Connection[],
    updateItem: UpdateItemFn,
    getLatestItems: () => CanvasItem[],
    options: RunGroupOptions = {},
): RunGroupHandle {
    let cancelled = false;

    const groupIds = groupItems.map(i => i.id);
    const groupIdSet = new Set(groupIds);
    const genNodeIds = new Set(groupItems.filter(i => GEN_NODE_TYPES.has(i.type)).map(i => i.id));
    const layers = topoSortGroupNodes(groupIds, allConnections);
    const intraConns = allConnections.filter(c => groupIdSet.has(c.sourceId) && groupIdSet.has(c.targetId));

    const failedNodeIds = new Set<string>();
    const upstreamOf = buildUpstreamMap(groupIds, intraConns);

    const progress: RunGroupProgress = {
        total: genNodeIds.size,
        completed: 0,
        running: 0,
        failed: 0,
        skipped: 0,
        activeNodeIds: [],
        label: '准备中...',
    };

    const notify = () => options.onProgress?.({ ...progress, activeNodeIds: [...progress.activeNodeIds] });

    const doPropagate = (nodeId: string) =>
        propagateResults(nodeId, intraConns, getLatestItems, updateItem);

    const promise = (async () => {
        notify();

        for (const layer of layers) {
            if (cancelled) break;

            const layerGenNodes = layer.filter(id => genNodeIds.has(id));

            await Promise.all(layerGenNodes.map(async (nodeId) => {
                if (cancelled) return;

                // Skip if upstream failed
                if (hasFailedUpstream(nodeId, upstreamOf, failedNodeIds)) {
                    progress.skipped += 1;
                    progress.label = `跳过 ${nodeId}（上游失败）`;
                    notify();
                    return;
                }

                // Skip already-completed (unless forceRerun)
                const currentItem = getLatestItems().find(i => i.id === nodeId);
                const currentStatus = currentItem ? getItemStatus(currentItem) : undefined;
                const currentPrompt = currentItem ? getItemPrompt(currentItem) : undefined;

                if (!options.forceRerun && currentStatus === 'completed') {
                    progress.skipped += 1;
                    progress.completed += 1;
                    progress.label = `跳过已完成: ${currentPrompt?.slice(0, 20) || nodeId}`;
                    notify();
                    doPropagate(nodeId);
                    return;
                }

                progress.running += 1;
                progress.activeNodeIds.push(nodeId);
                progress.label = `执行中: ${currentPrompt?.slice(0, 30) || nodeId}`;
                notify();

                try {
                    const item = getLatestItems().find(i => i.id === nodeId);
                    if (item) await executeNode(item, updateItem);
                    // Fetch updated item to get result
                    const updatedItem = getLatestItems().find(i => i.id === nodeId);
                    if (updatedItem && options.onNodeCompleted) {
                        options.onNodeCompleted(updatedItem);
                    }
                    progress.completed += 1;
                    doPropagate(nodeId);
                } catch (error) {
                    console.error(`[RunGroup] Node ${nodeId} failed:`, error);
                    failedNodeIds.add(nodeId);
                    progress.failed += 1;
                    updateItem(nodeId, { status: 'error', progress: 0 });
                } finally {
                    progress.running -= 1;
                    progress.activeNodeIds = progress.activeNodeIds.filter(id => id !== nodeId);
                    notify();
                }
            }));

            // Propagate non-gen nodes (passthrough data)
            for (const nodeId of layer.filter(id => !genNodeIds.has(id))) {
                if (cancelled) break;
                doPropagate(nodeId);
            }
        }

        progress.label = cancelled
            ? '已取消'
            : progress.failed > 0
                ? `完成（${progress.failed} 个失败）`
                : '全部完成';
        notify();
    })();

    return {
        promise,
        cancel: () => { cancelled = true; },
    };
}
