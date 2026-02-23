import { useCallback } from 'react';
import type { Dispatch, SetStateAction, RefObject } from 'react';
import { CanvasItem, Connection } from '@/types';

interface UseCanvasArrangeActionsOptions {
  items: CanvasItem[];
  connections: Connection[];
  selectedIds: string[];
  selectedConnectionId: string | null;
  pushHistory: () => void;
  updateItems: (items: CanvasItem[]) => void;
  updateConnections: (connections: Connection[]) => void;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setSelectedConnectionId: Dispatch<SetStateAction<string | null>>;
  containerRef: RefObject<HTMLDivElement>;
  setViewportState: (state: { scale: number; offsetX: number; offsetY: number }) => void;
  updateItem: (id: string, updates: Partial<CanvasItem>) => void;
}

export function useCanvasArrangeActions({
  items,
  connections,
  selectedIds,
  selectedConnectionId,
  pushHistory,
  updateItems,
  updateConnections,
  setSelectedIds,
  setSelectedConnectionId,
  containerRef,
  setViewportState,
  updateItem,
}: UseCanvasArrangeActionsOptions) {
  const canGroup = selectedIds.length >= 2;
  const canUngroup = selectedIds.some(id => !!items.find(item => item.id === id)?.groupId);

  const deleteSelected = useCallback(() => {
    if (selectedConnectionId) {
      pushHistory();
      updateConnections(connections.filter(c => c.id !== selectedConnectionId));
      setSelectedConnectionId(null);
      return;
    }

    if (selectedIds.length > 0) {
      pushHistory();
      const selectedSet = new Set(selectedIds);
      updateItems(items.filter(i => !selectedSet.has(i.id)));
      updateConnections(connections.filter(c =>
        !selectedSet.has(c.sourceId) && !selectedSet.has(c.targetId)
      ));
      setSelectedIds([]);
    }
  }, [selectedConnectionId, pushHistory, updateConnections, connections, selectedIds, updateItems, items, setSelectedConnectionId, setSelectedIds]);

  const duplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    pushHistory();
    const selectedSet = new Set(selectedIds);
    const maxZ = items.reduce((max, item) => Math.max(max, item.zIndex ?? 0), 0);
    const clones = items
      .filter(item => selectedSet.has(item.id))
      .map((item, index) => ({
        ...item,
        id: `item-${Date.now()}-${index}`,
        x: item.x + 24,
        y: item.y + 24,
        zIndex: maxZ + 1 + index,
      }));

    if (clones.length === 0) return;
    updateItems([...items, ...clones]);
    setSelectedIds(clones.map(item => item.id));
    setSelectedConnectionId(null);
  }, [selectedIds, pushHistory, items, updateItems, setSelectedIds, setSelectedConnectionId]);

  const bringSelectedToFront = useCallback(() => {
    if (selectedIds.length === 0) return;
    pushHistory();
    const selectedSet = new Set(selectedIds);
    const maxZ = items.reduce((max, item) => Math.max(max, item.zIndex ?? 0), 0);
    let cursor = maxZ + 1;
    updateItems(items.map(item => {
      if (!selectedSet.has(item.id)) return item;
      const updated = { ...item, zIndex: cursor };
      cursor += 1;
      return updated;
    }));
  }, [selectedIds, pushHistory, items, updateItems]);

  const fitToSelection = useCallback(() => {
    if (selectedIds.length === 0 || !containerRef.current) return;
    const selectedSet = new Set(selectedIds);
    const selectedItems = items.filter(item => selectedSet.has(item.id));
    if (selectedItems.length === 0) return;

    const minX = Math.min(...selectedItems.map(item => item.x));
    const minY = Math.min(...selectedItems.map(item => item.y));
    const maxX = Math.max(...selectedItems.map(item => item.x + item.width));
    const maxY = Math.max(...selectedItems.map(item => item.y + item.height));
    const contentWidth = Math.max(1, maxX - minX);
    const contentHeight = Math.max(1, maxY - minY);

    const rect = containerRef.current.getBoundingClientRect();
    const padding = 120;
    const fitScale = Math.min(
      (rect.width - padding) / contentWidth,
      (rect.height - padding) / contentHeight
    );
    // Keep focus zoom within the same envelope as canvas zoom to avoid over-zoom.
    const scale = Math.max(0.1, Math.min(1, fitScale));

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    const nextOffsetX = rect.width / 2 - centerX * scale;
    const nextOffsetY = rect.height / 2 - centerY * scale;
    setViewportState({ scale, offsetX: nextOffsetX, offsetY: nextOffsetY });
  }, [selectedIds, containerRef, items, setViewportState]);

  const clearSelectedVideoInput = useCallback(() => {
    if (selectedIds.length !== 1) return;
    const selectedNode = items.find(item => item.id === selectedIds[0]);
    if (!selectedNode || selectedNode.type !== 'video-gen') return;
    pushHistory();
    updateItem(selectedNode.id, {
      inputImageUrl: undefined,
      videoFirstFrameUrl: undefined,
      videoLastFrameUrl: undefined,
      videoReferenceImageUrls: [],
    });
  }, [selectedIds, items, pushHistory, updateItem]);

  const alignSelected = useCallback((mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (selectedIds.length < 2) return;
    pushHistory();
    const selectedSet = new Set(selectedIds);
    const selected = items.filter(item => selectedSet.has(item.id));
    if (selected.length < 2) return;

    const left = Math.min(...selected.map(i => i.x));
    const right = Math.max(...selected.map(i => i.x + i.width));
    const top = Math.min(...selected.map(i => i.y));
    const bottom = Math.max(...selected.map(i => i.y + i.height));
    const center = (left + right) / 2;
    const middle = (top + bottom) / 2;

    updateItems(items.map(item => {
      if (!selectedSet.has(item.id)) return item;
      switch (mode) {
        case 'left':
          return { ...item, x: left };
        case 'center':
          return { ...item, x: center - item.width / 2 };
        case 'right':
          return { ...item, x: right - item.width };
        case 'top':
          return { ...item, y: top };
        case 'middle':
          return { ...item, y: middle - item.height / 2 };
        case 'bottom':
          return { ...item, y: bottom - item.height };
        default:
          return item;
      }
    }));
  }, [selectedIds, pushHistory, items, updateItems]);

  const distributeSelected = useCallback((axis: 'horizontal' | 'vertical') => {
    if (selectedIds.length < 3) return;
    pushHistory();
    const selectedSet = new Set(selectedIds);
    const selected = items.filter(item => selectedSet.has(item.id));
    if (selected.length < 3) return;

    if (axis === 'horizontal') {
      const ordered = [...selected].sort((a, b) => a.x - b.x);
      const first = ordered[0];
      const last = ordered[ordered.length - 1];
      const span = (last.x + last.width) - first.x;
      const totalWidth = ordered.reduce((sum, item) => sum + item.width, 0);
      const gap = (span - totalWidth) / (ordered.length - 1);
      if (!Number.isFinite(gap)) return;

      let cursor = first.x;
      const nextX = new Map<string, number>();
      ordered.forEach(item => {
        nextX.set(item.id, cursor);
        cursor += item.width + gap;
      });

      updateItems(items.map(item => (
        selectedSet.has(item.id) ? { ...item, x: nextX.get(item.id) ?? item.x } : item
      )));
      return;
    }

    const ordered = [...selected].sort((a, b) => a.y - b.y);
    const first = ordered[0];
    const last = ordered[ordered.length - 1];
    const span = (last.y + last.height) - first.y;
    const totalHeight = ordered.reduce((sum, item) => sum + item.height, 0);
    const gap = (span - totalHeight) / (ordered.length - 1);
    if (!Number.isFinite(gap)) return;

    let cursor = first.y;
    const nextY = new Map<string, number>();
    ordered.forEach(item => {
      nextY.set(item.id, cursor);
      cursor += item.height + gap;
    });

    updateItems(items.map(item => (
      selectedSet.has(item.id) ? { ...item, y: nextY.get(item.id) ?? item.y } : item
    )));
  }, [selectedIds, pushHistory, items, updateItems]);

  const groupSelected = useCallback(() => {
    if (selectedIds.length < 2) return;
    pushHistory();
    const nextGroupId = `group-${Date.now()}`;
    const selectedSet = new Set(selectedIds);
    updateItems(items.map(item => (
      selectedSet.has(item.id)
        ? { ...item, groupId: nextGroupId }
        : item
    )));
  }, [selectedIds, pushHistory, items, updateItems]);

  const ungroupSelected = useCallback(() => {
    const selectedSet = new Set(selectedIds);
    const targetGroupIds = new Set(
      items
        .filter(item => selectedSet.has(item.id) && item.groupId)
        .map(item => item.groupId as string)
    );
    if (targetGroupIds.size === 0) return;

    pushHistory();
    updateItems(items.map(item => (
      item.groupId && targetGroupIds.has(item.groupId)
        ? { ...item, groupId: undefined }
        : item
    )));
  }, [selectedIds, items, pushHistory, updateItems]);

  const layoutSelectedGrid = useCallback(() => {
    if (selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const selected = items.filter(item => selectedSet.has(item.id));
    if (selected.length < 2) return;

    pushHistory();
    const ordered = [...selected].sort((a, b) => {
      if (a.y === b.y) return a.x - b.x;
      return a.y - b.y;
    });

    const cols = Math.max(1, Math.ceil(Math.sqrt(ordered.length)));
    const gapX = 32;
    const gapY = 32;
    const minX = Math.min(...ordered.map(i => i.x));
    const minY = Math.min(...ordered.map(i => i.y));
    const cellWidth = Math.max(...ordered.map(i => i.width));
    const cellHeight = Math.max(...ordered.map(i => i.height));

    const nextPos = new Map<string, { x: number; y: number }>();
    ordered.forEach((item, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      nextPos.set(item.id, {
        x: minX + col * (cellWidth + gapX),
        y: minY + row * (cellHeight + gapY),
      });
    });

    updateItems(items.map(item => {
      const pos = nextPos.get(item.id);
      if (!pos) return item;
      return { ...item, x: pos.x, y: pos.y };
    }));
  }, [selectedIds, items, pushHistory, updateItems]);

  const layoutSelectedHorizontal = useCallback(() => {
    if (selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const selected = items.filter(item => selectedSet.has(item.id));
    if (selected.length < 2) return;

    pushHistory();
    const ordered = [...selected].sort((a, b) => a.x - b.x);
    const minX = Math.min(...ordered.map(i => i.x));
    const minY = Math.min(...ordered.map(i => i.y));
    const gapX = 32;

    let cursorX = minX;
    const nextPos = new Map<string, { x: number; y: number }>();
    ordered.forEach(item => {
      nextPos.set(item.id, { x: cursorX, y: minY });
      cursorX += item.width + gapX;
    });

    updateItems(items.map(item => {
      const pos = nextPos.get(item.id);
      if (!pos) return item;
      return { ...item, x: pos.x, y: pos.y };
    }));
  }, [selectedIds, items, pushHistory, updateItems]);

  const layoutSelectedVertical = useCallback(() => {
    if (selectedIds.length < 2) return;
    const selectedSet = new Set(selectedIds);
    const selected = items.filter(item => selectedSet.has(item.id));
    if (selected.length < 2) return;

    pushHistory();
    const ordered = [...selected].sort((a, b) => a.y - b.y);
    const minX = Math.min(...ordered.map(i => i.x));
    const minY = Math.min(...ordered.map(i => i.y));
    const gapY = 28;

    let cursorY = minY;
    const nextPos = new Map<string, { x: number; y: number }>();
    ordered.forEach(item => {
      nextPos.set(item.id, { x: minX, y: cursorY });
      cursorY += item.height + gapY;
    });

    updateItems(items.map(item => {
      const pos = nextPos.get(item.id);
      if (!pos) return item;
      return { ...item, x: pos.x, y: pos.y };
    }));
  }, [selectedIds, items, pushHistory, updateItems]);

  return {
    canGroup,
    canUngroup,
    deleteSelected,
    duplicateSelected,
    bringSelectedToFront,
    fitToSelection,
    clearSelectedVideoInput,
    alignSelected,
    distributeSelected,
    groupSelected,
    ungroupSelected,
    layoutSelectedGrid,
    layoutSelectedHorizontal,
    layoutSelectedVertical,
  };
}
