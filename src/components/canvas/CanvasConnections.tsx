import React from 'react';
import { ConnectionLine, ConnectionPreview } from './ConnectionLine';
import { CanvasItem, Connection, LineStyle } from '@/types';
import { getOutputPortPosition, getInputPortPosition } from '@/lib/canvas/portPosition';

interface CanvasConnectionsProps {
    connections: Connection[];
    items: CanvasItem[];
    selectedConnectionId: string | null;
    highlightConnections: boolean;
    onSelectConnection: (id: string) => void;
    connectionDrag: {
        isActive: boolean;
        sourceNodeId: string | null;
        sourcePort: string;
        currentPoint: { x: number; y: number };
    };
    dragOriginPortType: 'source' | 'target' | null;
    currentLineStyle: LineStyle;
}

export const CanvasConnections: React.FC<CanvasConnectionsProps> = ({
    connections,
    items,
    selectedConnectionId,
    highlightConnections,
    onSelectConnection,
    connectionDrag,
    dragOriginPortType,
    currentLineStyle,
}) => {
    return (
        <>
            {/* 渲染连线 */}
            {connections.map(conn => {
                const sourceNode = items.find(i => i.id === conn.sourceId);
                const targetNode = items.find(i => i.id === conn.targetId);
                if (!sourceNode || !targetNode) return null;

                return (
                    <ConnectionLine
                        key={conn.id}
                        connection={conn}
                        sourceNode={sourceNode}
                        targetNode={targetNode}
                        isSelected={selectedConnectionId === conn.id}
                        isHighlighted={highlightConnections}
                        onSelect={() => onSelectConnection(conn.id)}
                    />
                );
            })}

            {/* 渲染连线预览 */}
            {connectionDrag.isActive && (() => {
                const anchorNode = items.find(i => i.id === connectionDrag.sourceNodeId);
                if (!anchorNode) return null;

                const startPoint = dragOriginPortType === 'source'
                    ? getOutputPortPosition(anchorNode)
                    : getInputPortPosition(anchorNode, connectionDrag.sourcePort);

                return (
                    <ConnectionPreview
                        startPoint={startPoint}
                        endPoint={connectionDrag.currentPoint}
                        lineStyle={currentLineStyle}
                    />
                );
            })()}
        </>
    );
};
