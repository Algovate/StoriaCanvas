import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { CanvasItem, Point } from '@/types';

export interface SelectionBoxState {
  isActive: boolean;
  start: Point;
  current: Point;
}

interface UseSelectionBoxOptions {
  items: CanvasItem[];
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
}

export function useSelectionBox({ items, setSelectedIds }: UseSelectionBoxOptions) {
  const [selectionBox, setSelectionBox] = useState<SelectionBoxState>({
    isActive: false,
    start: { x: 0, y: 0 },
    current: { x: 0, y: 0 },
  });

  const beginSelection = useCallback((start: Point) => {
    setSelectionBox({
      isActive: true,
      start,
      current: start,
    });
  }, []);

  const updateSelection = useCallback((current: Point) => {
    setSelectionBox(prev => (prev.isActive ? { ...prev, current } : prev));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectionBox(prev => ({ ...prev, isActive: false }));
  }, []);

  const finalizeSelection = useCallback((shiftKey: boolean) => {
    if (!selectionBox.isActive) return;

    const minX = Math.min(selectionBox.start.x, selectionBox.current.x);
    const maxX = Math.max(selectionBox.start.x, selectionBox.current.x);
    const minY = Math.min(selectionBox.start.y, selectionBox.current.y);
    const maxY = Math.max(selectionBox.start.y, selectionBox.current.y);
    const width = maxX - minX;
    const height = maxY - minY;

    if (width < 4 && height < 4) {
      clearSelection();
      return;
    }

    const hitIds = items
      .filter(item => (
        item.x < maxX &&
        item.x + item.width > minX &&
        item.y < maxY &&
        item.y + item.height > minY
      ))
      .map(item => item.id);

    setSelectedIds(prev => {
      if (!shiftKey) return hitIds;
      const merged = new Set([...prev, ...hitIds]);
      return Array.from(merged);
    });
    clearSelection();
  }, [selectionBox, items, setSelectedIds, clearSelection]);

  return {
    selectionBox,
    beginSelection,
    updateSelection,
    clearSelection,
    finalizeSelection,
  };
}
