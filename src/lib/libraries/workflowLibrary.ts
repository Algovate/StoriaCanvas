/**
 * Workflow Library — storage, serialization, and template helpers.
 *
 * Follows the same localStorage pattern as assetsLibrary.ts.
 */

import { CanvasItem, Connection, LineStyle, Point } from '@/types';
import { Workflow, WorkflowNodeTemplate, WorkflowConnectionTemplate } from '@/types/workflow';

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

export const WORKFLOW_STORAGE_KEY = 'storia.workflows.my.v1';

export function parseStoredWorkflows(raw: string | null): Workflow[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((w): w is Workflow =>
            w &&
            typeof w.id === 'string' &&
            typeof w.name === 'string' &&
            Array.isArray(w.nodes) &&
            Array.isArray(w.connections),
        );
    } catch {
        return [];
    }
}

// ---------------------------------------------------------------------------
// Public (built-in) workflows
// ---------------------------------------------------------------------------

const fallbackCover =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#312e81"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" fill="#a5b4fc" font-family="sans-serif" font-size="18">Workflow</text></svg>',
    );

export const PUBLIC_WORKFLOWS: Workflow[] = [
    {
        id: 'public-wf-text-to-image',
        scope: 'public',
        name: 'Text → Image',
        description: 'Generate an image from a text prompt',
        coverUrl: fallbackCover,
        tags: ['text', 'image', 'basic'],
        nodes: [
            { templateId: 'n1', type: 'text-gen', label: 'Prompt Generator', relativeX: 0, relativeY: 0, width: 320, height: 260, prompt: 'Write a vivid visual description for an image' },
            { templateId: 'n2', type: 'image-gen', label: 'Image Output', relativeX: 400, relativeY: 0, width: 320, height: 320 },
        ],
        connections: [
            { sourceTemplateId: 'n1', targetTemplateId: 'n2', targetPort: 'input', lineStyle: 'bezier' as LineStyle },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'public-wf-image-to-video',
        scope: 'public',
        name: 'Image → Video',
        description: 'Animate a still image into a video clip',
        coverUrl: fallbackCover,
        tags: ['image', 'video', 'animation'],
        nodes: [
            { templateId: 'n1', type: 'image-gen', label: 'Source Image', relativeX: 0, relativeY: 0, width: 320, height: 320, prompt: 'A cinematic shot of a futuristic city at sunset' },
            { templateId: 'n2', type: 'video-gen', label: 'Video Output', relativeX: 400, relativeY: 0, width: 320, height: 320 },
        ],
        connections: [
            { sourceTemplateId: 'n1', targetTemplateId: 'n2', targetPort: 'first_frame', lineStyle: 'bezier' as LineStyle },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
    {
        id: 'public-wf-text-image-video',
        scope: 'public',
        name: 'Text → Image → Video Pipeline',
        description: 'Full creative pipeline: text → image → video',
        coverUrl: fallbackCover,
        tags: ['pipeline', 'full', 'text', 'image', 'video'],
        nodes: [
            { templateId: 'n1', type: 'text-gen', label: 'Scene Description', relativeX: 0, relativeY: 0, width: 320, height: 260, prompt: 'Write a cinematic scene description with visual details' },
            { templateId: 'n2', type: 'image-gen', label: 'Image Generation', relativeX: 400, relativeY: 0, width: 320, height: 320 },
            { templateId: 'n3', type: 'video-gen', label: 'Video Animation', relativeX: 800, relativeY: 0, width: 320, height: 320 },
        ],
        connections: [
            { sourceTemplateId: 'n1', targetTemplateId: 'n2', targetPort: 'input', lineStyle: 'bezier' as LineStyle },
            { sourceTemplateId: 'n2', targetTemplateId: 'n3', targetPort: 'first_frame', lineStyle: 'bezier' as LineStyle },
        ],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
    },
];

// ---------------------------------------------------------------------------
// Node type visual config for diagram
// ---------------------------------------------------------------------------

const NODE_COLORS: Record<string, { bg: string; border: string; icon: string }> = {
    'text-gen': { bg: '#1e3a5f', border: '#3b82f6', icon: '✏️' },
    'image-gen': { bg: '#3b1f5e', border: '#a855f7', icon: '🎨' },
    'video-gen': { bg: '#1e3b3b', border: '#14b8a6', icon: '🎬' },
    'text': { bg: '#1e3a5f', border: '#60a5fa', icon: '📝' },
    'image': { bg: '#3b2e1e', border: '#f59e0b', icon: '🖼️' },
    'video': { bg: '#1e3b3b', border: '#2dd4bf', icon: '📹' },
    'image-editor': { bg: '#3b1f5e', border: '#c084fc', icon: '✂️' },
    'video-editor': { bg: '#1e3b3b', border: '#5eead4', icon: '🎞️' },
    'image-display': { bg: '#3b2e1e', border: '#fbbf24', icon: '🖼️' },
    'video-display': { bg: '#1e3b3b', border: '#34d399', icon: '📹' },
    'audio-display': { bg: '#2e1e3b', border: '#e879f9', icon: '🔊' },
    'storyboard': { bg: '#3b2e1e', border: '#fb923c', icon: '📋' },
    'table': { bg: '#1e2e3b', border: '#38bdf8', icon: '📊' },
    'shape': { bg: '#2e2e2e', border: '#94a3b8', icon: '⬡' },
};

const NODE_LABELS: Record<string, string> = {
    'text-gen': 'Text',
    'image-gen': 'Image Gen',
    'video-gen': 'Video Gen',
    'text': 'Text',
    'image': 'Image',
    'video': 'Video',
    'image-editor': 'Img Edit',
    'video-editor': 'Vid Edit',
    'image-display': 'Image',
    'video-display': 'Video',
    'audio-display': 'Audio',
    'storyboard': 'Storyboard',
    'table': 'Table',
    'shape': 'Shape',
};

const defaultNodeColor = { bg: '#2e2e2e', border: '#94a3b8', icon: '◻️' };

// ---------------------------------------------------------------------------
// Generate diagram SVG from workflow data
// ---------------------------------------------------------------------------

export function generateWorkflowDiagramSvg(
    nodes: WorkflowNodeTemplate[],
    connections: WorkflowConnectionTemplate[],
): string {
    if (nodes.length === 0) return fallbackCover;

    const svgW = 400;
    const svgH = 300;
    const boxW = 100;
    const boxH = 48;
    const padX = 40;
    const padY = 50;

    // Lay out nodes in a simple left-to-right grid within svg bounds
    // Use topological sort (or approximate via relativeX) for horizontal ordering
    const sorted = [...nodes].sort((a, b) => a.relativeX - b.relativeX || a.relativeY - b.relativeY);

    // Calculate positions to fit within svg
    const cols = Math.min(sorted.length, 4);
    const rows = Math.ceil(sorted.length / cols);
    const gapX = (svgW - padX * 2 - boxW) / Math.max(cols - 1, 1);
    const gapY = (svgH - padY * 2 - boxH) / Math.max(rows - 1, 1);

    const positions = new Map<string, { cx: number; cy: number }>();
    sorted.forEach((node, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const cx = padX + col * gapX + boxW / 2;
        const cy = padY + row * gapY + boxH / 2;
        positions.set(node.templateId, { cx, cy });
    });

    // Build connection lines
    const lines = connections.map(conn => {
        const src = positions.get(conn.sourceTemplateId);
        const tgt = positions.get(conn.targetTemplateId);
        if (!src || !tgt) return '';
        // Arrow from right side of source to left side of target
        const x1 = src.cx + boxW / 2;
        const y1 = src.cy;
        const x2 = tgt.cx - boxW / 2;
        const y2 = tgt.cy;
        const midX = (x1 + x2) / 2;
        return `<path d="M${x1},${y1} C${midX},${y1} ${midX},${y2} ${x2},${y2}" fill="none" stroke="rgba(148,163,184,0.5)" stroke-width="2" stroke-linecap="round"/>` +
            `<polygon points="${x2},${y2} ${x2 - 7},${y2 - 4} ${x2 - 7},${y2 + 4}" fill="rgba(148,163,184,0.6)"/>`;
    }).join('');

    // Build node boxes
    const boxes = sorted.map(node => {
        const pos = positions.get(node.templateId);
        if (!pos) return '';
        const colors = NODE_COLORS[node.type] || defaultNodeColor;
        const label = NODE_LABELS[node.type] || node.type;
        const x = pos.cx - boxW / 2;
        const y = pos.cy - boxH / 2;
        return `<rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="10" fill="${colors.bg}" stroke="${colors.border}" stroke-width="2"/>` +
            `<text x="${pos.cx}" y="${pos.cy - 2}" text-anchor="middle" font-size="16">${colors.icon}</text>` +
            `<text x="${pos.cx}" y="${pos.cy + 16}" text-anchor="middle" fill="#e2e8f0" font-family="system-ui,sans-serif" font-size="11" font-weight="500">${label}</text>`;
    }).join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}">` +
        `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient></defs>` +
        `<rect width="100%" height="100%" fill="url(#bg)"/>` +
        lines + boxes +
        `</svg>`;

    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// ---------------------------------------------------------------------------
// Cover inference
// ---------------------------------------------------------------------------

import { getItemUrl, getItemThumbnail, getItemPrompt } from '@/lib/canvas/canvasItemHelpers';

export function inferWorkflowCover(groupItems: CanvasItem[]): string {
    // Prefer an item with a thumbnail or url
    for (const item of groupItems) {
        const thumb = getItemThumbnail(item);
        if (thumb) return thumb;
        const url = getItemUrl(item);
        if (url) return url;
    }
    return fallbackCover;
}

export function createWorkflowTemplatesFromGroup(
    groupItems: CanvasItem[],
    allConnections: Connection[],
): { nodes: WorkflowNodeTemplate[]; connections: WorkflowConnectionTemplate[] } {
    const groupIdSet = new Set(groupItems.map(i => i.id));
    const minX = Math.min(...groupItems.map(i => i.x));
    const minY = Math.min(...groupItems.map(i => i.y));
    const idMap = new Map<string, string>();

    // Map item IDs to stable template IDs
    groupItems.forEach((item, idx) => idMap.set(item.id, `t${idx}`));

    const nodes: WorkflowNodeTemplate[] = groupItems.map(item => ({
        templateId: idMap.get(item.id)!,
        type: item.type,
        relativeX: item.x - minX,
        relativeY: item.y - minY,
        width: item.width,
        height: item.height,
        prompt: getItemPrompt(item),
        ports: item.ports,
    }));

    // ... (rest is same)
    const connections: WorkflowConnectionTemplate[] = allConnections
        .filter(c => groupIdSet.has(c.sourceId) && groupIdSet.has(c.targetId))
        .map(c => ({
            sourceTemplateId: idMap.get(c.sourceId)!,
            targetTemplateId: idMap.get(c.targetId)!,
            sourcePort: c.sourcePort,
            targetPort: c.targetPort,
            lineStyle: c.lineStyle,
        }));

    return { nodes, connections };
}

// ... CreateWorkflowFromGroup uses map too

export function createWorkflowFromGroup(
    name: string,
    groupItems: CanvasItem[],
    allConnections: Connection[],
    coverUrl?: string,
): Workflow {
    const groupIdSet = new Set(groupItems.map(i => i.id));

    // Normalize positions: shift so top-left is (0,0)
    const minX = Math.min(...groupItems.map(i => i.x));
    const minY = Math.min(...groupItems.map(i => i.y));

    // Map canvas item IDs → stable template IDs
    const idMap = new Map<string, string>();
    groupItems.forEach((item, idx) => {
        idMap.set(item.id, `t${idx}`);
    });

    const nodes: WorkflowNodeTemplate[] = groupItems.map(item => ({
        templateId: idMap.get(item.id)!,
        type: item.type,
        relativeX: item.x - minX,
        relativeY: item.y - minY,
        width: item.width,
        height: item.height,
        prompt: getItemPrompt(item),
        ports: item.ports,
    }));

    // ... (rest same)
    const connections: WorkflowConnectionTemplate[] = allConnections
        .filter(c => groupIdSet.has(c.sourceId) && groupIdSet.has(c.targetId))
        .map(c => ({
            sourceTemplateId: idMap.get(c.sourceId)!,
            targetTemplateId: idMap.get(c.targetId)!,
            sourcePort: c.sourcePort,
            targetPort: c.targetPort,
            lineStyle: c.lineStyle,
        }));

    const now = new Date().toISOString();
    const groupId = groupItems[0]?.groupId;

    return {
        id: `wf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        scope: 'my',
        name: name.trim() || 'Untitled Workflow',
        coverUrl: coverUrl || inferWorkflowCover(groupItems),
        tags: Array.from(new Set(groupItems.map(i => i.type))),
        nodes,
        connections,
        createdAt: now,
        updatedAt: now,
        sourceGroupId: groupId,
    };
}

export function updateWorkflowFromGroup(
    original: Workflow,
    groupItems: CanvasItem[],
    allConnections: Connection[],
): Workflow {
    const groupIdSet = new Set(groupItems.map(i => i.id));

    // Normalize positions
    const minX = Math.min(...groupItems.map(i => i.x));
    const minY = Math.min(...groupItems.map(i => i.y));

    // Map canvas item IDs → stable template IDs
    const idMap = new Map<string, string>();
    groupItems.forEach((item, idx) => {
        idMap.set(item.id, `t${idx}`);
    });

    const nodes: WorkflowNodeTemplate[] = groupItems.map(item => ({
        templateId: idMap.get(item.id)!,
        type: item.type,
        relativeX: item.x - minX,
        relativeY: item.y - minY,
        width: item.width,
        height: item.height,
        prompt: getItemPrompt(item),
        ports: item.ports,
    }));

    const connections: WorkflowConnectionTemplate[] = allConnections
        .filter(c => groupIdSet.has(c.sourceId) && groupIdSet.has(c.targetId))
        .map(c => ({
            sourceTemplateId: idMap.get(c.sourceId)!,
            targetTemplateId: idMap.get(c.targetId)!,
            sourcePort: c.sourcePort,
            targetPort: c.targetPort,
            lineStyle: c.lineStyle,
        }));

    return {
        ...original,
        nodes,
        connections,
        updatedAt: new Date().toISOString(),
        tags: Array.from(new Set(groupItems.map(i => i.type))),
        coverUrl: inferWorkflowCover(groupItems) || original.coverUrl, // Update cover if possible
    };
}

// ...

export function applyWorkflowToCanvas(
    workflow: Workflow,
    insertOrigin: Point,
): { items: CanvasItem[]; connections: Connection[] } {
    const groupId = `group-${Date.now()}`;
    const workflowId = workflow.id;
    const templateToItemId = new Map<string, string>();
    const now = Date.now();

    const items: CanvasItem[] = workflow.nodes.map((node, idx) => {
        const itemId = `item-${now}-${idx}`;
        templateToItemId.set(node.templateId, itemId);
        return {
            id: itemId,
            type: node.type,
            groupId,
            workflowId,
            x: insertOrigin.x + node.relativeX,
            y: insertOrigin.y + node.relativeY,
            width: node.width,
            height: node.height,
            prompt: node.prompt, // This might be undefined on some types, but that's fine for 'any' cast or permissive creation
            ports: node.ports,
            status: 'idle' as const,
            progress: 0,
        } as any as CanvasItem; // Cast to bypass strict union checks for prompt/fields presence
    });

    const connections: Connection[] = workflow.connections.map((conn, idx) => ({
        id: `conn-${now}-${idx}`,
        sourceId: templateToItemId.get(conn.sourceTemplateId)!,
        targetId: templateToItemId.get(conn.targetTemplateId)!,
        sourcePort: conn.sourcePort,
        targetPort: conn.targetPort,
        lineStyle: conn.lineStyle,
    }));

    return { items, connections };
}
