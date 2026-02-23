import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
// Force update
import { CanvasItem, ViewportState } from '@/types';
import './MiniMap.css';

interface MiniMapProps {
  items: CanvasItem[];
  viewport: ViewportState;
  containerWidth: number;
  containerHeight: number;
  onViewportCenterChange: (centerX: number, centerY: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onScaleChange: (scale: number) => void;

  width: number;
  height: number;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  items,
  viewport,
  containerWidth,
  containerHeight,
  onViewportCenterChange,
  onZoomIn,
  onZoomOut,
  onResetView,
  onScaleChange,

  width,
  height,
}) => {
  const [draggingViewport, setDraggingViewport] = useState(false);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    startCenterX: number;
    startCenterY: number;
  } | null>(null);

  const viewportCanvas = useMemo(() => {
    const viewW = containerWidth || window.innerWidth;
    const viewH = containerHeight || window.innerHeight;
    const widthInCanvas = viewW / viewport.scale;
    const heightInCanvas = viewH / viewport.scale;
    const left = -viewport.offsetX / viewport.scale;
    const top = -viewport.offsetY / viewport.scale;
    return {
      left,
      top,
      width: widthInCanvas,
      height: heightInCanvas,
      centerX: left + widthInCanvas / 2,
      centerY: top + heightInCanvas / 2,
    };
  }, [containerWidth, containerHeight, viewport]);

  const bounds = useMemo(() => {
    if (items.length === 0) {
      return { minX: viewportCanvas.left - 500, minY: viewportCanvas.top - 500, maxX: viewportCanvas.left + viewportCanvas.width + 500, maxY: viewportCanvas.top + viewportCanvas.height + 500 };
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    items.forEach(item => {
      minX = Math.min(minX, item.x);
      minY = Math.min(minY, item.y);
      maxX = Math.max(maxX, item.x + item.width);
      maxY = Math.max(maxY, item.y + item.height);
    });

    minX = Math.min(minX, viewportCanvas.left);
    minY = Math.min(minY, viewportCanvas.top);
    maxX = Math.max(maxX, viewportCanvas.left + viewportCanvas.width);
    maxY = Math.max(maxY, viewportCanvas.top + viewportCanvas.height);

    const padding = 140;
    return {
      minX: minX - padding,
      minY: minY - padding,
      maxX: maxX + padding,
      maxY: maxY + padding,
    };
  }, [items, viewportCanvas]);

  const groupBounds = useMemo(() => {
    const byGroup = new Map<string, CanvasItem[]>();
    items.forEach((item) => {
      if (!item.groupId) return;
      const list = byGroup.get(item.groupId) || [];
      list.push(item);
      byGroup.set(item.groupId, list);
    });

    return Array.from(byGroup.entries())
      .filter(([, groupItems]) => groupItems.length > 1)
      .map(([groupId, groupItems]) => {
        const minX = Math.min(...groupItems.map((item) => item.x));
        const minY = Math.min(...groupItems.map((item) => item.y));
        const maxX = Math.max(...groupItems.map((item) => item.x + item.width));
        const maxY = Math.max(...groupItems.map((item) => item.y + item.height));
        return {
          groupId,
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
      });
  }, [items]);

  const contentWidth = bounds.maxX - bounds.minX;
  const contentHeight = bounds.maxY - bounds.minY;

  const mapPadding = 10;
  const scaleX = (width - mapPadding * 2) / Math.max(1, contentWidth);
  const scaleY = (height - mapPadding * 2) / Math.max(1, contentHeight);
  const minimapScale = Math.min(scaleX, scaleY);
  const contentRenderWidth = contentWidth * minimapScale;
  const contentRenderHeight = contentHeight * minimapScale;
  const originX = (width - contentRenderWidth) / 2;
  const originY = (height - contentRenderHeight) / 2;

  const viewportInMinimap = useMemo(() => {
    return {
      x: originX + (viewportCanvas.left - bounds.minX) * minimapScale,
      y: originY + (viewportCanvas.top - bounds.minY) * minimapScale,
      width: viewportCanvas.width * minimapScale,
      height: viewportCanvas.height * minimapScale,
    };
  }, [viewportCanvas, bounds, minimapScale, originX, originY]);

  const toCanvasPoint = useCallback((clientX: number, clientY: number, rect: DOMRect) => {
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const canvasX = bounds.minX + (localX - originX) / minimapScale;
    const canvasY = bounds.minY + (localY - originY) / minimapScale;
    return { x: canvasX, y: canvasY };
  }, [bounds.minX, bounds.minY, originX, originY, minimapScale]);

  const handleBackgroundMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const p = toCanvasPoint(e.clientX, e.clientY, rect);
    onViewportCenterChange(p.x, p.y);
  };

  const handleViewportMouseDown = (e: React.MouseEvent<SVGRectElement>) => {
    e.stopPropagation();
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const p = toCanvasPoint(e.clientX, e.clientY, rect);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startCenterX: viewportCanvas.centerX,
      startCenterY: viewportCanvas.centerY,
    };
    onViewportCenterChange(p.x, p.y);
    setDraggingViewport(true);
  };

  useEffect(() => {
    if (!draggingViewport) return;
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const dx = (e.clientX - dragRef.current.startX) / minimapScale;
      const dy = (e.clientY - dragRef.current.startY) / minimapScale;
      onViewportCenterChange(dragRef.current.startCenterX + dx, dragRef.current.startCenterY + dy);
    };
    const onUp = () => {
      setDraggingViewport(false);
      dragRef.current = null;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingViewport, minimapScale, onViewportCenterChange]);

  const getItemColor = useCallback((item: CanvasItem) => {
    switch (item.type) {
      case 'image':
      case 'image-display':
      case 'image-gen':
        return { fill: 'rgba(56, 189, 248, 0.78)', stroke: 'rgba(186, 230, 253, 0.85)' };
      case 'video':
      case 'video-display':
      case 'video-editor':
      case 'video-gen':
        return { fill: 'rgba(168, 85, 247, 0.72)', stroke: 'rgba(221, 214, 254, 0.82)' };
      case 'text':
      case 'text-gen':
        return { fill: 'rgba(34, 197, 94, 0.72)', stroke: 'rgba(187, 247, 208, 0.82)' };
      case 'storyboard':
        return { fill: 'rgba(245, 158, 11, 0.72)', stroke: 'rgba(254, 215, 170, 0.85)' };
      case 'audio-display':
        return { fill: 'rgba(245, 158, 11, 0.72)', stroke: 'rgba(254, 240, 138, 0.85)' };
      default:
        return { fill: 'rgba(148, 163, 184, 0.72)', stroke: 'rgba(226, 232, 240, 0.82)' };
    }
  }, []);

  return (
    <div className="minimap">
      <div className="minimap-header">
        <span className="minimap-title">Navigator</span>
        <div className="minimap-header-actions">
          <span className="minimap-scale-chip">{Math.round(viewport.scale * 100)}%</span>
        </div>
      </div>
      <svg className="minimap-canvas" width={width} height={height} viewBox={`0 0 ${width} ${height}`} onMouseDown={handleBackgroundMouseDown}>
        <defs>
          <pattern id="minimap-grid" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="7" cy="7" r="0.8" fill="rgba(148,163,184,0.18)" />
          </pattern>
          <linearGradient id="minimap-bg-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(10,14,24,0.96)" />
            <stop offset="100%" stopColor="rgba(5,8,16,0.96)" />
          </linearGradient>
        </defs>
        <rect width={width} height={height} fill="url(#minimap-bg-grad)" rx="10" />
        <rect width={width} height={height} fill="url(#minimap-grid)" rx="10" />
        <g transform={`translate(${originX}, ${originY})`}>
          <rect
            width={contentRenderWidth}
            height={contentRenderHeight}
            fill="rgba(148,163,184,0.045)"
            stroke="rgba(148,163,184,0.25)"
            strokeWidth={0.8}
            rx={8}
          />
          {groupBounds.map((group) => (
            <rect
              key={`group-${group.groupId}`}
              x={(group.x - bounds.minX) * minimapScale}
              y={(group.y - bounds.minY) * minimapScale}
              width={Math.max(4, group.width * minimapScale)}
              height={Math.max(4, group.height * minimapScale)}
              fill="rgba(125, 211, 252, 0.04)"
              stroke="rgba(148, 163, 184, 0.55)"
              strokeDasharray="3 2"
              strokeWidth={0.9}
              rx={3}
            />
          ))}
          {items.map((item) => {
            const c = getItemColor(item);
            return (
              <rect
                key={item.id}
                x={(item.x - bounds.minX) * minimapScale}
                y={(item.y - bounds.minY) * minimapScale}
                width={Math.max(2, item.width * minimapScale)}
                height={Math.max(2, item.height * minimapScale)}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={0.7}
                opacity={0.9}
                rx={2}
              />
            );
          })}
        </g>
        <rect
          x={viewportInMinimap.x - 1}
          y={viewportInMinimap.y - 1}
          width={Math.max(20, viewportInMinimap.width) + 2}
          height={Math.max(16, viewportInMinimap.height) + 2}
          fill="transparent"
          stroke="rgba(59,130,246,0.35)"
          strokeWidth={2}
          rx={7}
          pointerEvents="none"
        />
        <rect
          className={`minimap-viewport ${draggingViewport ? 'dragging' : ''}`}
          x={viewportInMinimap.x}
          y={viewportInMinimap.y}
          width={Math.max(20, viewportInMinimap.width)}
          height={Math.max(16, viewportInMinimap.height)}
          fill="rgba(59, 130, 246, 0.15)"
          stroke="rgba(96, 165, 250, 0.95)"
          strokeWidth={1.4}
          rx={6}
          onMouseDown={handleViewportMouseDown}
        />
      </svg>
      <div className="minimap-controls">
        <div className="minimap-controls-pill">




          <button className="minimap-control-btn minimap-fit-btn" onClick={onResetView} title="Reset to 100% and center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M5 2H2V5M9 2H12V5M12 9V12H9M2 9V12H5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>

          <div className="minimap-zoom-rail">
            <div className="minimap-zoom-rail-track" />
            <input
              className="minimap-zoom-range"
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={viewport.scale}
              onChange={(e) => onScaleChange(Number(e.target.value))}
              title="Zoom"
            />
            <div
              className="minimap-zoom-rail-thumb"
              style={{ left: `${Math.max(0, Math.min(100, ((viewport.scale - 0.1) / (1 - 0.1)) * 100))}%` }}
            />
          </div>
          <button className="minimap-control-btn" onClick={onZoomOut} title="Zoom out">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6H9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
          <button className="minimap-control-btn" onClick={onZoomIn} title="Zoom in">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M6 2.5V9.5M2.5 6H9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};
