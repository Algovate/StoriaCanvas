import React from 'react';
import { Connection, CanvasItem, Point, LineStyle } from '@/types';
import { getInputPortPosition, getOutputPortPosition } from '@/lib/canvas/portPosition';
import './ConnectionLine.css';

interface ConnectionLineProps {
  connection: Connection;
  sourceNode: CanvasItem;
  targetNode: CanvasItem;
  isSelected?: boolean;
  isHighlighted?: boolean;
  onSelect?: () => void;
}

export const ConnectionLine: React.FC<ConnectionLineProps> = ({
  connection,
  sourceNode,
  targetNode,
  isSelected = false,
  isHighlighted = false,
  onSelect,
}) => {
  // 计算端口位置
  const start = getOutputPortPosition(sourceNode);
  const end = getInputPortPosition(targetNode, connection.targetPort || 'input');

  // 生成路径数据
  const getPathData = (): string => {
    const dx = end.x - start.x;

    switch (connection.lineStyle) {
      case 'bezier':
        // 贝塞尔曲线
        const curvature = 0.5;
        const cp1x = start.x + dx * curvature;
        const cp1y = start.y;
        const cp2x = end.x - dx * curvature;
        const cp2y = end.y;
        return `M ${start.x} ${start.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${end.x} ${end.y}`;

      case 'step':
        // 折线（阶梯状）
        const midX = (start.x + end.x) / 2;
        return `M ${start.x} ${start.y} L ${midX} ${start.y} L ${midX} ${end.y} L ${end.x} ${end.y}`;

      case 'dashed':
      case 'dotted':
      case 'solid':
      default:
        // 直线
        return `M ${start.x} ${start.y} L ${end.x} ${end.y}`;
    }
  };

  // 获取线条样式
  const getStrokeDasharray = (): string => {
    switch (connection.lineStyle) {
      case 'dashed':
        return '8, 4';
      case 'dotted':
        return '2, 4';
      default:
        return 'none';
    }
  };

  const color = connection.color || '#4a9eff';
  const pathData = getPathData();
  const strokeWidth = isSelected ? 3 : 2;

  return (
    <g
      className={`connection-line ${isSelected ? 'selected' : ''} ${connection.animated ? 'animated' : ''} ${isHighlighted ? 'highlighted' : ''}`}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
    >
      {/* 主线条 */}
      <path
        d={pathData}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={getStrokeDasharray()}
        strokeLinecap="round"
        className="connection-path"
      />

      {/* 选中时的外发光效果 */}
      {isSelected && (
        <path
          d={pathData}
          stroke={color}
          strokeWidth={strokeWidth + 4}
          fill="none"
          strokeDasharray={getStrokeDasharray()}
          strokeLinecap="round"
          opacity={0.3}
          className="connection-glow"
        />
      )}

      {/* 连线箭头 */}
      <defs>
        <marker
          id={`arrowhead-${connection.id}`}
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill={color} />
        </marker>
      </defs>
      <path
        d={pathData}
        stroke={color}
        strokeWidth={1}
        fill="none"
        strokeDasharray={getStrokeDasharray()}
        markerEnd={`url(#arrowhead-${connection.id})`}
        opacity={0}
      />

      {/* 连线标签 */}
      {connection.label && (
        <g>
          <rect
            x={(start.x + end.x) / 2 - 20}
            y={(start.y + end.y) / 2 - 10}
            width={40}
            height={20}
            rx={4}
            fill="rgba(0, 0, 0, 0.7)"
          />
          <text
            x={(start.x + end.x) / 2}
            y={(start.y + end.y) / 2 + 4}
            textAnchor="middle"
            fill="#fff"
            fontSize={10}
            className="connection-label"
          >
            {connection.label}
          </text>
        </g>
      )}

      {/* 端口点 */}
      <circle
        cx={start.x}
        cy={start.y}
        r={5}
        fill="#8b5cf6"
        className="port-point source-port"
      />
      <circle
        cx={end.x}
        cy={end.y}
        r={5}
        fill="#22c55e"
        className="port-point target-port"
      />
    </g>
  );
};

// 拖拽连线预览
interface ConnectionPreviewProps {
  startPoint: Point;
  endPoint: Point;
  lineStyle: LineStyle;
  color?: string;
}

export const ConnectionPreview: React.FC<ConnectionPreviewProps> = ({
  startPoint,
  endPoint,
  lineStyle,
  color = '#4a9eff',
}) => {
  const getPathData = (): string => {
    const dx = endPoint.x - startPoint.x;

    switch (lineStyle) {
      case 'bezier':
        const curvature = 0.5;
        const cp1x = startPoint.x + dx * curvature;
        const cp1y = startPoint.y;
        const cp2x = endPoint.x - dx * curvature;
        const cp2y = endPoint.y;
        return `M ${startPoint.x} ${startPoint.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${endPoint.x} ${endPoint.y}`;

      case 'step':
        const midX = (startPoint.x + endPoint.x) / 2;
        return `M ${startPoint.x} ${startPoint.y} L ${midX} ${startPoint.y} L ${midX} ${endPoint.y} L ${endPoint.x} ${endPoint.y}`;

      default:
        return `M ${startPoint.x} ${startPoint.y} L ${endPoint.x} ${endPoint.y}`;
    }
  };

  const getStrokeDasharray = (): string => {
    switch (lineStyle) {
      case 'dashed':
        return '8, 4';
      case 'dotted':
        return '2, 4';
      default:
        return 'none';
    }
  };

  return (
    <g className="connection-preview" pointerEvents="none">
      <path
        d={getPathData()}
        stroke={color}
        strokeWidth={2}
        fill="none"
        strokeDasharray={getStrokeDasharray()}
        strokeLinecap="round"
        opacity={0.6}
        className="connection-preview-path"
      />
      <circle
        cx={startPoint.x}
        cy={startPoint.y}
        r={5}
        fill="#8b5cf6"
      />
      <circle
        cx={endPoint.x}
        cy={endPoint.y}
        r={5}
        fill="#22c55e"
        opacity={0.5}
        className="connection-preview-end"
      />
    </g>
  );
};
