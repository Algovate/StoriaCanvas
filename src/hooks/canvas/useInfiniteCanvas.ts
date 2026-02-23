import { useState, useRef, useCallback, useEffect } from 'react';
import { Point, ViewportState } from '@/types';

interface UseInfiniteCanvasOptions {
  minScale?: number;
  maxScale?: number;
  initialScale?: number;
  forcePanMode?: boolean;
}

export const useInfiniteCanvas = (options: UseInfiniteCanvasOptions = {}) => {
  const {
    minScale = 0.1,
    maxScale = 5,
    initialScale = 1,
    forcePanMode = false,
  } = options;

  const [viewport, setViewport] = useState<ViewportState>({
    scale: initialScale,
    offsetX: 0,
    offsetY: 0,
  });

  const [isPanning, setIsPanning] = useState(false);
  const dragStartRef = useRef<Point>({ x: 0, y: 0 });
  const viewportStartRef = useRef<ViewportState>(viewport);
  const containerRef = useRef<HTMLDivElement>(null);

  // 屏幕坐标转画布坐标
  const screenToCanvas = useCallback((point: Point): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return point;
    return {
      x: (point.x - rect.left - viewport.offsetX) / viewport.scale,
      y: (point.y - rect.top - viewport.offsetY) / viewport.scale,
    };
  }, [viewport]);

  // 画布坐标转屏幕坐标
  const canvasToScreen = useCallback((point: Point): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return point;
    return {
      x: point.x * viewport.scale + viewport.offsetX + rect.left,
      y: point.y * viewport.scale + viewport.offsetY + rect.top,
    };
  }, [viewport]);

  // 默认滚轮平移；Ctrl/Cmd + 滚轮缩放
  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.cancelable) {
      e.preventDefault();
    }

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Ctrl/Cmd + 滚轮：缩放（保留以鼠标为中心）
    if (e.ctrlKey || e.metaKey) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const canvasX = (mouseX - viewport.offsetX) / viewport.scale;
      const canvasY = (mouseY - viewport.offsetY) / viewport.scale;
      // 默认细粒度缩放；按住 Shift 使用快速步进
      const fastZoom = e.shiftKey;
      const delta = e.deltaY > 0
        ? (fastZoom ? 0.8 : 0.92)
        : (fastZoom ? 1.2 : 1.08);
      const newScale = Math.max(minScale, Math.min(maxScale, viewport.scale * delta));
      const newOffsetX = mouseX - canvasX * newScale;
      const newOffsetY = mouseY - canvasY * newScale;
      setViewport({
        scale: newScale,
        offsetX: newOffsetX,
        offsetY: newOffsetY,
      });
      return;
    }

    // 默认：滚轮/触控板移动画布
    setViewport({
      ...viewport,
      offsetX: viewport.offsetX - e.deltaX,
      offsetY: viewport.offsetY - e.deltaY,
    });
  }, [viewport, minScale, maxScale]);

  // 开始平移
  const handlePanStart = useCallback((e: React.MouseEvent) => {
    if (e.button === 1 || (e.button === 0 && (e.altKey || forcePanMode))) { // 中键 / Alt+左键 / 拖拽模式左键
      setIsPanning(true);
      dragStartRef.current = { x: e.clientX, y: e.clientY };
      viewportStartRef.current = viewport;
      if (e.cancelable) {
        e.preventDefault();
      }
    }
  }, [viewport, forcePanMode]);

  // 移动
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setViewport({
        ...viewport,
        offsetX: viewportStartRef.current.offsetX + dx,
        offsetY: viewportStartRef.current.offsetY + dy,
      });
    }
  }, [isPanning, viewport]);

  // 结束平移
  const handlePanEnd = useCallback(() => {
    setIsPanning(false);
  }, []);

  // 监听全局鼠标事件
  useEffect(() => {
    if (isPanning) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handlePanEnd);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handlePanEnd);
      };
    }
  }, [isPanning, handleMouseMove, handlePanEnd]);

  // 重置视图
  const resetView = useCallback(() => {
    setViewport({
      scale: initialScale,
      offsetX: 0,
      offsetY: 0,
    });
  }, [initialScale]);

  // 设置缩放
  const setScale = useCallback((scale: number, center?: Point) => {
    const newScale = Math.max(minScale, Math.min(maxScale, scale));
    if (center) {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const canvasX = (center.x - rect.left - viewport.offsetX) / viewport.scale;
      const canvasY = (center.y - rect.top - viewport.offsetY) / viewport.scale;
      setViewport({
        scale: newScale,
        offsetX: center.x - rect.left - canvasX * newScale,
        offsetY: center.y - rect.top - canvasY * newScale,
      });
    } else {
      setViewport({ ...viewport, scale: newScale });
    }
  }, [viewport, minScale, maxScale]);

  return {
    containerRef,
    viewport,
    isPanning,
    screenToCanvas,
    canvasToScreen,
    handleWheel,
    handlePanStart,
    resetView,
    setScale,
    setViewportState: setViewport,
  };
};
