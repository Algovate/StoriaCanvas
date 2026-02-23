import { useCallback, useRef, useState } from 'react';
import { CanvasItem, Connection } from '@/types';
import { runGroup, RunGroupHandle, RunGroupProgress } from '@/lib/nodes/runGroup';

const GEN_TYPES = new Set(['text-gen', 'image-gen', 'video-gen']);

interface UseRunGroupArgs {
    items: CanvasItem[];
    connections: Connection[];
    updateItem: (id: string, updates: Partial<CanvasItem>) => void;
    showToast: (message: string, type: 'info' | 'error') => void;
    onNodeCompleted?: (item: CanvasItem) => void;
}

export function useRunGroup({ items, connections, updateItem, showToast, onNodeCompleted }: UseRunGroupArgs) {
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState<RunGroupProgress | null>(null);
    const [runningGroupId, setRunningGroupId] = useState<string | null>(null);
    const handleRef = useRef<RunGroupHandle | null>(null);
    const itemsRef = useRef(items);
    itemsRef.current = items;

    const startRun = useCallback((groupId: string) => {
        const groupItems = items.filter(i => i.groupId === groupId);
        if (groupItems.length === 0) {
            showToast('Group 内无节点', 'error');
            return;
        }
        if (!groupItems.some(i => GEN_TYPES.has(i.type))) {
            showToast('Group 内无生成节点，无需执行', 'info');
            return;
        }

        setIsRunning(true);
        setRunningGroupId(groupId);
        setProgress(null);

        const handle = runGroup(
            groupItems,
            connections,
            updateItem,
            () => itemsRef.current,
            {
                onProgress: (p) => setProgress({ ...p }),
                onNodeCompleted,
            },
        );
        handleRef.current = handle;

        handle.promise
            .then(() => {
                // Read progress from the final callback (closure captures latest)
                setProgress(prev => {
                    if (prev && prev.failed > 0) {
                        showToast(`Run Group 完成（${prev.failed} 个失败）`, 'error');
                    } else {
                        showToast('Run Group 全部完成', 'info');
                    }
                    return prev;
                });
            })
            .catch((err) => {
                console.error('[RunGroup] error:', err);
                showToast('Run Group 执行出错', 'error');
            })
            .finally(() => {
                setIsRunning(false);
                setRunningGroupId(null);
                handleRef.current = null;
            });
    }, [items, connections, updateItem, showToast, onNodeCompleted]);

    const stopRun = useCallback(() => {
        handleRef.current?.cancel();
        showToast('正在停止 Run Group...', 'info');
    }, [showToast]);

    /** Check if a specific group is currently running */
    const isGroupRunning = useCallback(
        (groupId: string) => isRunning && runningGroupId === groupId,
        [isRunning, runningGroupId],
    );

    return { isRunning, progress, runningGroupId, isGroupRunning, startRun, stopRun };
}
