import React, { useLayoutEffect, useRef, useState } from 'react';
import { CanvasItem as CanvasItemType } from '@/types';
import './CanvasItem.css';

interface BaseNodeWrapperProps {
    item: CanvasItemType;
    isSelected: boolean;
    selectedCount?: number;
    hidePorts?: boolean;
    connectionDragActive?: boolean;
    highlightedPort?: string;
    isImageOutpainting?: boolean;
    children: React.ReactNode;
    onMouseDown: (e: React.MouseEvent) => void;
    onResizeStart?: (
        e: React.MouseEvent,
        itemId: string,
        direction: 'nw' | 'ne' | 'sw' | 'se'
    ) => void;
    onPortMouseDown?: (
        e: React.MouseEvent,
        nodeId: string,
        portType: 'source' | 'target',
        portName: string
    ) => void;
    preventNativeDrag?: (e: React.DragEvent<HTMLElement>) => void;
}

const NODE_TYPES_WITH_BIDIRECTIONAL_PORTS: CanvasItemType['type'][] = [
    'text',
    'table',
    'storyboard',
    'text-gen',
    'image-gen',
    'image-display',
    'image-editor',
    'video-display',
    'video-editor',
    'video-gen',
    'audio-display',
    'text-editor',
    'character',
    'scene',
];

const NODE_TYPES_WITH_SOURCE_PORT = new Set<CanvasItemType['type']>([
    ...NODE_TYPES_WITH_BIDIRECTIONAL_PORTS,
    'image',
    'video',
]);

const NODE_TYPES_WITH_TARGET_PORT = new Set<CanvasItemType['type']>(
    NODE_TYPES_WITH_BIDIRECTIONAL_PORTS
);

export const BaseNodeWrapper: React.FC<BaseNodeWrapperProps> = ({
    item,
    isSelected,
    selectedCount = 0,
    hidePorts = false,
    connectionDragActive = false,
    highlightedPort,
    isImageOutpainting = false,
    children,
    onMouseDown,
    onResizeStart,
    onPortMouseDown,
    preventNativeDrag,
}) => {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [contentTopOffset, setContentTopOffset] = useState(0);

    const showNodeHandles = isSelected && selectedCount === 1 && !isImageOutpainting;
    const nodeClassName = `canvas-item canvas-node canvas-node-${item.type} ${isSelected ? 'item-selected' : ''}`;

    useLayoutEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const measure = () => {
            const contentEl = root.querySelector(
                '.image-display-preview-frame, .video-display-preview-frame, .audio-display-preview-frame, .image-gen-preview-frame, .video-gen-preview-frame, .text-gen-preview-frame, .item-content'
            ) as HTMLElement | null;
            if (!contentEl) {
                setContentTopOffset(0);
                return;
            }
            setContentTopOffset(contentEl.offsetTop || 0);
        };

        measure();

        const observer = new ResizeObserver(() => measure());
        observer.observe(root);

        return () => {
            observer.disconnect();
        };
    }, [item.type, item.width, item.height, isSelected]);

    const nodeStyle: React.CSSProperties = {
        position: 'absolute',
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
        zIndex: item.zIndex ?? 0,
        ['--node-content-top' as string]: `${contentTopOffset}px`,
    };

    const handleResizeMouseDown = (
        e: React.MouseEvent,
        direction: 'nw' | 'ne' | 'sw' | 'se'
    ) => {
        e.stopPropagation();
        e.preventDefault();
        onResizeStart?.(e, item.id, direction);
    };

    const renderResizeHandles = () => {
        if (!showNodeHandles) return null;
        return (
            <>
                <div className="resize-handle resize-handle-nw" onMouseDown={(e) => handleResizeMouseDown(e, 'nw')} />
                <div className="resize-handle resize-handle-ne" onMouseDown={(e) => handleResizeMouseDown(e, 'ne')} />
                <div className="resize-handle resize-handle-sw" onMouseDown={(e) => handleResizeMouseDown(e, 'sw')} />
                <div className="resize-handle resize-handle-se" onMouseDown={(e) => handleResizeMouseDown(e, 'se')} />
            </>
        );
    };

    const hasSourcePort = NODE_TYPES_WITH_SOURCE_PORT.has(item.type);
    const hasTargetPort = NODE_TYPES_WITH_TARGET_PORT.has(item.type);

    const renderPort = (
        portType: 'source' | 'target',
        portName: string,
        options?: {
            top?: string;
            title?: string;
        }
    ) => {
        if (hidePorts || !onPortMouseDown) return null;
        if (portType === 'source' && !hasSourcePort) return null;
        if (portType === 'target' && !hasTargetPort) return null;

        return (
            <div
                className={`node-port-wrapper ${portType === 'source' ? 'node-port-wrapper-output' : 'node-port-wrapper-input'} ${highlightedPort === portName ? 'snap-highlight' : ''}`}
                style={options?.top ? { top: options.top } : undefined}
                title={options?.title}
                onMouseDown={(e) => onPortMouseDown(e, item.id, portType, portName)}
            >
                <div className="port-dot-port" data-port-id={portName} data-node-id={item.id} data-port-type={portType} />
            </div>
        );
    };

    return (
        <div
            ref={rootRef}
            data-item-id={item.id}
            data-selected-count={selectedCount}
            data-connection-dragging={connectionDragActive ? 'true' : 'false'}
            className={nodeClassName}
            style={nodeStyle}
            onMouseDown={onMouseDown}
            onDragStart={preventNativeDrag}
        >
            {children}
            {renderPort('target', 'input')}
            {renderPort('source', 'output')}
            {renderResizeHandles()}
        </div>
    );
};
