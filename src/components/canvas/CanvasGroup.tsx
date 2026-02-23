import React from 'react';

type ResizeDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface CanvasGroupProps {
    group: {
        groupId: string;
        itemIds: string[];
        x: number;
        y: number;
        width: number;
        height: number;
        color?: string;
    };
    isActive: boolean;
    isRunning: boolean;
    progress?: { label?: string; completed: number; total: number };
    onMouseDown: (e: React.MouseEvent, itemIds: string[]) => void;
    onResizeStart: (e: React.MouseEvent, groupId: string, itemIds: string[], direction: ResizeDirection) => void;
}

export const CanvasGroup: React.FC<CanvasGroupProps> = ({
    group,
    isActive,
    isRunning,
    progress,
    onMouseDown,
    onResizeStart,
}) => {
    return (
        <div
            key={group.groupId}
            className={`group-boundary ${isActive ? 'active' : ''} ${isRunning ? 'running' : ''}`}
            style={{
                left: group.x,
                top: group.y,
                width: group.width,
                height: group.height,
                backgroundColor: group.color,
            }}
            onMouseDown={(e) => {
                if (e.target !== e.currentTarget) return;
                onMouseDown(e, group.itemIds);
            }}
        >
            <div
                className="group-boundary-title"
                onMouseDown={(e) => {
                    e.stopPropagation();
                    onMouseDown(e, group.itemIds);
                }}
            >
                {isRunning ? (progress?.label || 'Running...') : 'Group'}
            </div>
            {isRunning && progress && progress.total > 0 && (
                <div
                    className="group-run-progress-bar"
                    style={{ width: `${Math.round((progress.completed / progress.total) * 100)}%` }}
                />
            )}
            {isActive && (
                <>
                    <div className="group-resize-handle group-resize-handle-nw" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'nw')} />
                    <div className="group-resize-handle group-resize-handle-ne" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'ne')} />
                    <div className="group-resize-handle group-resize-handle-sw" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'sw')} />
                    <div className="group-resize-handle group-resize-handle-se" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'se')} />
                    <div className="group-resize-handle group-resize-handle-n" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'n')} />
                    <div className="group-resize-handle group-resize-handle-s" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 's')} />
                    <div className="group-resize-handle group-resize-handle-w" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'w')} />
                    <div className="group-resize-handle group-resize-handle-e" onMouseDown={(e) => onResizeStart(e, group.groupId, group.itemIds, 'e')} />
                </>
            )}
        </div>
    );
};
