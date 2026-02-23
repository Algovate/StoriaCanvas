import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { CanvasSnapshot } from '@/hooks/canvas/useCanvasHistory';
import { CanvasItem, Point } from '@/types';

type ResizeDirection = 'nw' | 'ne' | 'sw' | 'se';
type GroupResizeDirection = 'n' | 's' | 'w' | 'e' | 'nw' | 'ne' | 'sw' | 'se';

interface ResizeState {
  id: string;
  direction: ResizeDirection;
  startPoint: Point;
  startRect: Pick<CanvasItem, 'x' | 'y' | 'width' | 'height'>;
}

interface GroupResizeState {
  groupId: string;
  direction: GroupResizeDirection;
  startPoint: Point;
  startRect: { x: number; y: number; width: number; height: number };
  contentRect: { x: number; y: number; width: number; height: number };
  itemIds: string[];
  startItems: Record<string, Pick<CanvasItem, 'x' | 'y' | 'width' | 'height'>>;
}

interface GroupFramePadding {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

import { AlignmentGuides, EMPTY_ALIGNMENT_GUIDES, getSnappedRectPosition } from '@/lib/canvas/snapping';

interface UseNodeTransformInteractionsOptions {
  items: CanvasItem[];
  selectedIds: string[];
  isPanning: boolean;
  snapEnabled: boolean;
  snapThreshold: number;
  selectionBoxActive: boolean;
  connectionDragActive: boolean;
  screenToCanvas: (point: Point) => Point;
  updateItems: (items: CanvasItem[]) => void;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setSelectedConnectionId: Dispatch<SetStateAction<string | null>>;
  cloneSnapshot: (snapshot: CanvasSnapshot) => CanvasSnapshot;
  currentSnapshot: () => CanvasSnapshot;
  pushHistorySnapshot: (snapshot: CanvasSnapshot) => void;
  getGroupFramePadding: (groupId: string) => GroupFramePadding;
  onGroupFramePaddingChange: (groupId: string, padding: GroupFramePadding) => void;
}

export function useNodeTransformInteractions({
  items,
  selectedIds,
  isPanning,
  snapEnabled,
  snapThreshold,
  selectionBoxActive,
  connectionDragActive,
  screenToCanvas,
  updateItems,
  setSelectedIds,
  setSelectedConnectionId,
  cloneSnapshot,
  currentSnapshot,
  pushHistorySnapshot,
  getGroupFramePadding,
  onGroupFramePaddingChange,
}: UseNodeTransformInteractionsOptions) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [resizing, setResizing] = useState<ResizeState | null>(null);
  const [groupResizing, setGroupResizing] = useState<GroupResizeState | null>(null);
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuides>(EMPTY_ALIGNMENT_GUIDES);

  const dragStartPointRef = useRef<Point>({ x: 0, y: 0 });
  const dragTargetIdsRef = useRef<string[]>([]);
  const dragStartPositionsRef = useRef<Record<string, Point>>({});
  const interactionSnapshotRef = useRef<CanvasSnapshot | null>(null);

  const clearAlignmentGuides = useCallback(() => {
    setAlignmentGuides(EMPTY_ALIGNMENT_GUIDES);
  }, []);

  const getSnappedPosition = useCallback((
    nodeId: string,
    x: number,
    y: number,
    width: number,
    height: number
  ) => getSnappedRectPosition(items, [nodeId], x, y, width, height, snapEnabled, snapThreshold), [items, snapEnabled, snapThreshold]);

  const bringItemsToFront = useCallback((targetIds: string[]) => {
    if (targetIds.length === 0) return;
    const targetSet = new Set(targetIds);
    const maxZ = items.reduce((acc, current) => Math.max(acc, current.zIndex ?? 0), 0);
    const orderedTargets = items
      .filter(i => targetSet.has(i.id))
      .sort((a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0));

    if (orderedTargets.length === 0) return;

    let hasChange = false;
    let nextZ = maxZ + 1;
    const nextZMap = new Map<string, number>();
    orderedTargets.forEach(item => {
      nextZMap.set(item.id, nextZ);
      if ((item.zIndex ?? 0) !== nextZ) hasChange = true;
      nextZ += 1;
    });

    if (!hasChange) return;

    updateItems(
      items.map(item => (
        targetSet.has(item.id)
          ? { ...item, zIndex: nextZMap.get(item.id) ?? item.zIndex }
          : item
      ))
    );
  }, [items, updateItems]);

  const handleItemMouseDown = useCallback((e: React.MouseEvent, item: CanvasItem) => {
    e.stopPropagation();
    if (isPanning) return;

    const targetIds = [item.id];

    if (e.shiftKey) {
      setSelectedIds(prev => {
        const isSelected = targetIds.every(id => prev.includes(id));
        if (isSelected) {
          return prev.filter(id => !targetIds.includes(id));
        }
        return Array.from(new Set([...prev, ...targetIds]));
      });
      setDraggingId(null);
      setSelectedConnectionId(null);
      return;
    }

    const isGroupedBatchSelection =
      selectedIds.length > 1 &&
      !!item.groupId &&
      selectedIds.every(id => {
        const selectedItem = items.find(i => i.id === id);
        return !!selectedItem && selectedItem.groupId === item.groupId;
      });

    // 组内节点应可独立选中：当当前是同组批量选中时，点击任一组内节点退化为单选该节点
    const dragIds = isGroupedBatchSelection
      ? targetIds
      : (selectedIds.includes(item.id) && selectedIds.length > 1)
        ? selectedIds
        : targetIds;

    if (dragIds.length === 0) return;

    interactionSnapshotRef.current = cloneSnapshot(currentSnapshot());
    bringItemsToFront(dragIds);
    setSelectedIds(dragIds);
    setSelectedConnectionId(null);
    setDraggingId(dragIds[0]);

    const startPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
    dragStartPointRef.current = startPoint;
    dragTargetIdsRef.current = dragIds;
    dragStartPositionsRef.current = items
      .filter(i => dragIds.includes(i.id))
      .reduce<Record<string, Point>>((acc, i) => {
        acc[i.id] = { x: i.x, y: i.y };
        return acc;
      }, {});
  }, [isPanning, items, selectedIds, setSelectedIds, setSelectedConnectionId, cloneSnapshot, currentSnapshot, screenToCanvas, bringItemsToFront]);

  const handleGroupMouseDown = useCallback((e: React.MouseEvent, groupItemIds: string[]) => {
    e.stopPropagation();
    if (isPanning) return;
    if (groupItemIds.length === 0) return;

    interactionSnapshotRef.current = cloneSnapshot(currentSnapshot());
    bringItemsToFront(groupItemIds);
    setSelectedIds(groupItemIds);
    setSelectedConnectionId(null);
    setDraggingId(groupItemIds[0]);

    const startPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
    dragStartPointRef.current = startPoint;
    dragTargetIdsRef.current = groupItemIds;
    dragStartPositionsRef.current = items
      .filter(i => groupItemIds.includes(i.id))
      .reduce<Record<string, Point>>((acc, i) => {
        acc[i.id] = { x: i.x, y: i.y };
        return acc;
      }, {});
  }, [isPanning, items, setSelectedIds, setSelectedConnectionId, cloneSnapshot, currentSnapshot, screenToCanvas, bringItemsToFront]);

  const handleResizeStart = useCallback((
    e: React.MouseEvent,
    itemId: string,
    direction: ResizeDirection
  ) => {
    e.stopPropagation();
    if (isPanning) return;

    const item = items.find(i => i.id === itemId);
    if (!item) return;

    interactionSnapshotRef.current = cloneSnapshot(currentSnapshot());
    const startPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
    setSelectedIds([itemId]);
    setSelectedConnectionId(null);
    setDraggingId(null);
    setResizing({
      id: itemId,
      direction,
      startPoint,
      startRect: {
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
      },
    });
  }, [isPanning, items, cloneSnapshot, currentSnapshot, screenToCanvas, setSelectedIds, setSelectedConnectionId]);

  const handleGroupResizeStart = useCallback((
    e: React.MouseEvent,
    groupId: string,
    groupItemIds: string[],
    direction: GroupResizeDirection
  ) => {
    e.stopPropagation();
    if (isPanning) return;
    if (groupItemIds.length < 2) return;

    const groupItems = items.filter(i => groupItemIds.includes(i.id));
    if (groupItems.length < 2) return;

    const minX = Math.min(...groupItems.map(i => i.x));
    const minY = Math.min(...groupItems.map(i => i.y));
    const maxX = Math.max(...groupItems.map(i => i.x + i.width));
    const maxY = Math.max(...groupItems.map(i => i.y + i.height));

    interactionSnapshotRef.current = cloneSnapshot(currentSnapshot());
    setSelectedIds(groupItemIds);
    setSelectedConnectionId(null);
    setDraggingId(null);
    setResizing(null);

    const startPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
    const startItems = groupItems.reduce<Record<string, Pick<CanvasItem, 'x' | 'y' | 'width' | 'height'>>>((acc, item) => {
      acc[item.id] = {
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
      };
      return acc;
    }, {});

    const framePadding = getGroupFramePadding(groupId);

    setGroupResizing({
      groupId,
      direction,
      startPoint,
      startRect: {
        x: minX - framePadding.left,
        y: minY - framePadding.top,
        width: Math.max(1, maxX - minX + framePadding.left + framePadding.right),
        height: Math.max(1, maxY - minY + framePadding.top + framePadding.bottom),
      },
      contentRect: {
        x: minX,
        y: minY,
        width: Math.max(1, maxX - minX),
        height: Math.max(1, maxY - minY),
      },
      itemIds: groupItemIds,
      startItems,
    });
  }, [isPanning, items, cloneSnapshot, currentSnapshot, setSelectedIds, setSelectedConnectionId, screenToCanvas, getGroupFramePadding]);

  const handleTransformMouseMove = useCallback((e: React.MouseEvent) => {
    if (selectionBoxActive || connectionDragActive) return;

    if (groupResizing) {
      const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
      const dx = canvasPoint.x - groupResizing.startPoint.x;
      const dy = canvasPoint.y - groupResizing.startPoint.y;
      const minWidth = 220;
      const minHeight = 160;

      const startRect = groupResizing.startRect;
      const right = startRect.x + startRect.width;
      const bottom = startRect.y + startRect.height;

      let nextX = startRect.x;
      let nextY = startRect.y;
      let nextWidth = startRect.width;
      let nextHeight = startRect.height;

      if (groupResizing.direction.includes('e')) {
        nextWidth = Math.max(minWidth, startRect.width + dx);
      }
      if (groupResizing.direction.includes('s')) {
        nextHeight = Math.max(minHeight, startRect.height + dy);
      }
      if (groupResizing.direction.includes('w')) {
        nextWidth = Math.max(minWidth, startRect.width - dx);
        nextX = right - nextWidth;
      }
      if (groupResizing.direction.includes('n')) {
        nextHeight = Math.max(minHeight, startRect.height - dy);
        nextY = bottom - nextHeight;
      }

      const content = groupResizing.contentRect;
      onGroupFramePaddingChange(groupResizing.groupId, {
        left: Math.max(8, content.x - nextX),
        top: Math.max(8, content.y - nextY),
        right: Math.max(8, (nextX + nextWidth) - (content.x + content.width)),
        bottom: Math.max(8, (nextY + nextHeight) - (content.y + content.height)),
      });
      return;
    }

    if (resizing) {
      const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
      const dx = canvasPoint.x - resizing.startPoint.x;
      const dy = canvasPoint.y - resizing.startPoint.y;
      const minWidth = 180;
      const minHeight = 120;

      let nextX = resizing.startRect.x;
      let nextY = resizing.startRect.y;
      let nextWidth = resizing.startRect.width;
      let nextHeight = resizing.startRect.height;

      if (resizing.direction.includes('e')) {
        nextWidth = Math.max(minWidth, resizing.startRect.width + dx);
      }
      if (resizing.direction.includes('s')) {
        nextHeight = Math.max(minHeight, resizing.startRect.height + dy);
      }
      if (resizing.direction.includes('w')) {
        const right = resizing.startRect.x + resizing.startRect.width;
        nextWidth = Math.max(minWidth, resizing.startRect.width - dx);
        nextX = right - nextWidth;
      }
      if (resizing.direction.includes('n')) {
        const bottom = resizing.startRect.y + resizing.startRect.height;
        nextHeight = Math.max(minHeight, resizing.startRect.height - dy);
        nextY = bottom - nextHeight;
      }

      const hasHorizontalResize = resizing.direction.includes('e') || resizing.direction.includes('w');
      const hasVerticalResize = resizing.direction.includes('n') || resizing.direction.includes('s');
      const resizeAxisIntent: 'width' | 'height' =
        hasHorizontalResize && !hasVerticalResize
          ? 'width'
          : hasVerticalResize && !hasHorizontalResize
            ? 'height'
            : Math.abs(dx) >= Math.abs(dy)
              ? 'width'
              : 'height';

      updateItems(items.map(i =>
        i.id === resizing.id
          ? {
            ...i,
            x: nextX,
            y: nextY,
            width: nextWidth,
            height: nextHeight,
            imageAspectLockAxis:
              i.type === 'image-gen' || i.type === 'image-display' || i.type === 'image-editor'
                ? resizeAxisIntent
                : i.imageAspectLockAxis,
          }
          : i
      ));
      return;
    }

    if (!draggingId) return;

    const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
    const dx = canvasPoint.x - dragStartPointRef.current.x;
    const dy = canvasPoint.y - dragStartPointRef.current.y;
    const dragTargetSet = new Set(dragTargetIdsRef.current);

    if (dragTargetSet.size === 0) return;

    if (dragTargetSet.size === 1) {
      const onlyId = dragTargetIdsRef.current[0];
      const base = dragStartPositionsRef.current[onlyId];
      const node = items.find(i => i.id === onlyId);
      if (!base || !node) return;

      const proposedX = base.x + dx;
      const proposedY = base.y + dy;
      const snapped = getSnappedPosition(onlyId, proposedX, proposedY, node.width, node.height);
      setAlignmentGuides({
        vertical: snapped.vertical,
        horizontal: snapped.horizontal,
        verticalLabel: snapped.verticalLabel,
        horizontalLabel: snapped.horizontalLabel,
        verticalSource: snapped.verticalSource,
        horizontalSource: snapped.horizontalSource,
        verticalTargetAnchor: snapped.verticalTargetAnchor,
        horizontalTargetAnchor: snapped.horizontalTargetAnchor,
      });

      updateItems(items.map(i => (
        i.id === onlyId
          ? { ...i, x: snapped.x, y: snapped.y }
          : i
      )));
      return;
    }

    const dragIds = dragTargetIdsRef.current;
    const draggedItems = items.filter(i => dragTargetSet.has(i.id));
    if (draggedItems.length === 0) return;

    const proposedMinX = Math.min(...draggedItems.map(i => {
      const startPos = dragStartPositionsRef.current[i.id];
      return (startPos?.x ?? i.x) + dx;
    }));
    const proposedMinY = Math.min(...draggedItems.map(i => {
      const startPos = dragStartPositionsRef.current[i.id];
      return (startPos?.y ?? i.y) + dy;
    }));
    const proposedMaxX = Math.max(...draggedItems.map(i => {
      const startPos = dragStartPositionsRef.current[i.id];
      return (startPos?.x ?? i.x) + i.width;
    }));
    const proposedMaxY = Math.max(...draggedItems.map(i => {
      const startPos = dragStartPositionsRef.current[i.id];
      return (startPos?.y ?? i.y) + i.height;
    }));

    const snappedGroup = getSnappedRectPosition(
      items,
      dragIds,
      proposedMinX,
      proposedMinY,
      proposedMaxX - proposedMinX,
      proposedMaxY - proposedMinY,
      snapEnabled,
      snapThreshold
    );
    const snappedDx = snappedGroup.x - proposedMinX;
    const snappedDy = snappedGroup.y - proposedMinY;

    setAlignmentGuides({
      vertical: snappedGroup.vertical,
      horizontal: snappedGroup.horizontal,
      verticalLabel: snappedGroup.verticalLabel,
      horizontalLabel: snappedGroup.horizontalLabel,
      verticalSource: snappedGroup.verticalSource,
      horizontalSource: snappedGroup.horizontalSource,
      verticalTargetAnchor: snappedGroup.verticalTargetAnchor,
      horizontalTargetAnchor: snappedGroup.horizontalTargetAnchor,
    });

    updateItems(items.map(i => {
      if (!dragTargetSet.has(i.id)) return i;
      const startPos = dragStartPositionsRef.current[i.id];
      if (!startPos) return i;
      return {
        ...i,
        x: startPos.x + dx + snappedDx,
        y: startPos.y + dy + snappedDy,
      };
    }));
  }, [selectionBoxActive, connectionDragActive, groupResizing, resizing, draggingId, screenToCanvas, updateItems, items, getSnappedPosition, getSnappedRectPosition, onGroupFramePaddingChange]);

  const finalizeTransformInteraction = useCallback(() => {
    if ((draggingId || resizing || groupResizing) && interactionSnapshotRef.current) {
      const before = JSON.stringify(interactionSnapshotRef.current);
      const after = JSON.stringify(currentSnapshot());
      if (before !== after) {
        pushHistorySnapshot(interactionSnapshotRef.current);
      }
      interactionSnapshotRef.current = null;
    }
    setDraggingId(null);
    dragTargetIdsRef.current = [];
    dragStartPositionsRef.current = {};
    clearAlignmentGuides();
    setResizing(null);
    setGroupResizing(null);
  }, [draggingId, resizing, groupResizing, currentSnapshot, pushHistorySnapshot, clearAlignmentGuides]);

  return {
    draggingId,
    resizing,
    groupResizing,
    alignmentGuides,
    clearAlignmentGuides,
    handleItemMouseDown,
    handleGroupMouseDown,
    handleResizeStart,
    handleGroupResizeStart,
    handleTransformMouseMove,
    finalizeTransformInteraction,
  };
}
