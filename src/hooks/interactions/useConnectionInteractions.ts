import { useCallback, useMemo, useState } from 'react';
import { CanvasItem, Connection, ConnectionDragState, LineStyle, NodeType, Point } from '@/types';
import { validateConnection } from '@/lib/canvas/connectionRules';
import { getNodeMediaUrl, syncTargetFromSource } from '@/lib/canvas/connectionSync';
import { getNodeMenuAllowedTypes, getNodeMenuPortHints } from '@/lib/nodes/nodeMenuRules';
import { getDefaultNodeSize } from '@/lib/nodes/nodeDefaults';
import { getItemUrl, getItemThumbnail, getItemContent, getItemPrompt } from '@/lib/canvas/canvasItemHelpers';
import { composeVideoImageInputs } from '@/lib/utils/videoGenSync';

export interface NodeMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  canvasPoint: Point;
  sourceNodeId: string;
  originPortType: 'source' | 'target';
  anchorPort: string;
}

interface UseConnectionInteractionsOptions {
  items: CanvasItem[];
  connections: Connection[];
  currentLineStyle: LineStyle;
  isAnimated: boolean;
  screenToCanvas: (point: Point) => Point;
  showToast: (message: string, type?: 'error' | 'info') => void;
  pushHistory: () => void;
  updateConnections: (next: Connection[]) => void;
  updateItems: (next: CanvasItem[]) => void;
  addItem: (type: NodeType, extras?: Partial<CanvasItem>, position?: Point) => CanvasItem;
}

export interface DropPortMeta {
  nodeId: string;
  port: string;
  portType: 'source' | 'target';
}

interface ResolvedEndpoints {
  sourceNodeId: string;
  sourcePort: string;
  targetNodeId: string;
  targetPort: string;
}

const resolveDropPortElement = (e: MouseEvent): HTMLElement | null => {
  const fromPoint = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
  const rawTarget = (e.target as HTMLElement | null);
  return fromPoint?.closest('[data-port-id]') ?? rawTarget?.closest('[data-port-id]') ?? null;
};

const parseDropPortMeta = (el: HTMLElement | null): DropPortMeta | null => {
  if (!el) return null;
  const nodeId = el.getAttribute('data-node-id');
  const port = el.getAttribute('data-port-id');
  const portType = el.getAttribute('data-port-type');
  if (!nodeId || !port || (portType !== 'source' && portType !== 'target')) return null;
  return { nodeId, port, portType };
};

const resolveConnectionEndpoints = (
  dragOriginPortType: 'source' | 'target',
  dragSourceNodeId: string,
  dragSourcePort: string,
  drop: DropPortMeta
): ResolvedEndpoints => {
  if (dragOriginPortType === 'source') {
    return {
      sourceNodeId: dragSourceNodeId,
      sourcePort: dragSourcePort,
      targetNodeId: drop.nodeId,
      targetPort: drop.port,
    };
  }
  return {
    sourceNodeId: drop.nodeId,
    sourcePort: drop.port,
    targetNodeId: dragSourceNodeId,
    targetPort: dragSourcePort,
  };
};

const isValidDropDirection = (
  dragOriginPortType: 'source' | 'target',
  dragSourceNodeId: string,
  drop: DropPortMeta
) => {
  if (drop.nodeId === dragSourceNodeId) return false;
  if (dragOriginPortType === 'source') return drop.portType === 'target';
  return drop.portType === 'source';
};

const isDuplicateConnection = (
  connections: Connection[],
  endpoints: ResolvedEndpoints
) => connections.some(conn =>
  conn.sourceId === endpoints.sourceNodeId &&
  conn.targetId === endpoints.targetNodeId &&
  conn.sourcePort === endpoints.sourcePort &&
  conn.targetPort === endpoints.targetPort
);

export function useConnectionInteractions({
  items,
  connections,
  currentLineStyle,
  isAnimated,
  screenToCanvas,
  showToast,
  pushHistory,
  updateConnections,
  updateItems,
  addItem,
  snapTarget,
}: UseConnectionInteractionsOptions & { snapTarget?: DropPortMeta | null }) {
  const [connectionDrag, setConnectionDrag] = useState<ConnectionDragState>({
    isActive: false,
    sourceNodeId: '',
    sourcePort: 'output',
    currentPoint: { x: 0, y: 0 },
  });
  const [dragOriginPortType, setDragOriginPortType] = useState<'source' | 'target'>('source');
  const [nodeMenu, setNodeMenu] = useState<NodeMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    canvasPoint: { x: 0, y: 0 },
    sourceNodeId: '',
    originPortType: 'source',
    anchorPort: 'output',
  });

  const resetConnectionDragState = useCallback(() => {
    setConnectionDrag({
      isActive: false,
      sourceNodeId: '',
      sourcePort: 'output',
      currentPoint: { x: 0, y: 0 },
    });
    setDragOriginPortType('source');
  }, []);

  const closeNodeMenu = useCallback(() => {
    setNodeMenu(prev => ({ ...prev, isOpen: false }));
  }, []);

  const openNodeMenuAt = useCallback((screenPoint: Point, canvasPoint: Point) => {
    setNodeMenu({
      isOpen: true,
      x: screenPoint.x,
      y: screenPoint.y,
      canvasPoint,
      sourceNodeId: '',
      originPortType: 'source',
      anchorPort: 'input',
    });
  }, []);

  const handlePortMouseDown = useCallback((
    e: React.MouseEvent,
    nodeId: string,
    portType: 'source' | 'target',
    portName: string
  ) => {
    e.stopPropagation();
    e.preventDefault();

    const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });

    setConnectionDrag({
      isActive: true,
      sourceNodeId: nodeId,
      sourcePort: portName,
      currentPoint: canvasPoint,
    });
    setDragOriginPortType(portType);
  }, [screenToCanvas]);

  const handleCreateNodeFromMenu = useCallback((nodeType: NodeType) => {
    if (!nodeMenu.isOpen) return;

    const { canvasPoint, sourceNodeId, originPortType, anchorPort } = nodeMenu;
    const anchorNode = items.find(i => i.id === sourceNodeId);
    if (!anchorNode) {
      addItem(nodeType, {}, canvasPoint);
      closeNodeMenu();
      return;
    }

    // ...

    // ... (imports)

    // ...

    const { width, height } = getDefaultNodeSize(nodeType);

    if (originPortType === 'source') {
      const sourceNode = anchorNode;
      const targetPort = nodeType === 'video-gen' ? 'first_frame' : 'input';
      const virtualTarget = {
        id: '__virtual_target__',
        type: nodeType,
        x: 0,
        y: 0,
        width,
        height,
      } as CanvasItem;
      const validation = validateConnection(sourceNode, virtualTarget, targetPort);
      if (!validation.valid) {
        showToast(validation.reason || '当前节点不可连接');
        return;
      }

      const extras: any = {};
      const sourceMedia = getItemUrl(sourceNode) || getItemThumbnail(sourceNode);
      const textSeed = getItemContent(sourceNode) || getItemPrompt(sourceNode);
      if (sourceMedia) {
        if (
          nodeType === 'image-display' ||
          nodeType === 'image-editor' ||
          nodeType === 'video-display' ||
          nodeType === 'video-editor'
        ) {
          extras.url = sourceMedia;
          extras.thumbnail = sourceMedia;
          if ((nodeType === 'image-display' || nodeType === 'image-editor') && 'imageUrls' in sourceNode && sourceNode.imageUrls && sourceNode.imageUrls.length > 0) {
            extras.imageUrls = sourceNode.imageUrls;
            extras.imageActiveIndex = sourceNode.imageActiveIndex ?? 0;
            extras.imageCollapsed = sourceNode.imageCollapsed ?? true;
          }
        }
        if (nodeType === 'image-gen') {
          extras.inputImages = [{ id: sourceNodeId, url: sourceMedia }];
          extras.thumbnail = sourceMedia;
        }
        if (nodeType === 'video-gen') {
          const videoImageInputs = composeVideoImageInputs(sourceMedia, [], sourceNodeId);
          extras.inputImages = videoImageInputs.inputImages;
          extras.videoFirstFrameUrl = videoImageInputs.videoFirstFrameUrl;
          extras.videoReferenceImageUrls = videoImageInputs.videoReferenceImageUrls;
          extras.thumbnail = sourceMedia;
        }
      }
      if (nodeType === 'text-gen' && textSeed) {
        extras.prompt = textSeed;
      } else if (nodeType === 'storyboard') {
        extras.storyboardShots = [
          {
            id: `shot-${Date.now()}`,
            shotNumber: 1,
            firstFrameImage: sourceMedia,
            visualDescription: textSeed || '',
            contentDescription: textSeed || '',
            startSeconds: 0,
            durationSeconds: 5,
            sceneLabel: 'Scene 1',
          },
        ];
      } else {
        const prompt = getItemPrompt(sourceNode);
        if (prompt) {
          extras.prompt = prompt;
        }
      }
      extras.sourceId = sourceNodeId;

      const newNode = addItem(nodeType, extras, {
        x: canvasPoint.x - width / 2,
        y: canvasPoint.y - height / 2,
      });

      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        sourceId: sourceNodeId,
        targetId: newNode.id,
        sourcePort: 'output',
        targetPort,
        lineStyle: currentLineStyle,
        animated: isAnimated,
      };
      updateConnections([...connections, newConnection]);
    } else {
      const targetNode = anchorNode;
      const targetPort = anchorPort || 'input';
      const virtualSource = {
        id: '__virtual_source__',
        type: nodeType,
        x: 0,
        y: 0,
        width,
        height,
      } as CanvasItem;
      const validation = validateConnection(virtualSource, targetNode, targetPort);
      if (!validation.valid) {
        showToast(validation.reason || '当前节点不可连接');
        return;
      }

      const newNode = addItem(nodeType, {}, {
        x: canvasPoint.x - width / 2,
        y: canvasPoint.y - height / 2,
      });

      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        sourceId: newNode.id,
        targetId: targetNode.id,
        sourcePort: 'output',
        targetPort,
        lineStyle: currentLineStyle,
        animated: isAnimated,
      };
      updateConnections([...connections, newConnection]);
    }

    closeNodeMenu();
  }, [nodeMenu, items, addItem, currentLineStyle, isAnimated, connections, updateConnections, showToast, closeNodeMenu]);

  const handleConnectionMouseUp = useCallback((e: MouseEvent) => {
    if (!connectionDrag.isActive) return;

    const dropPort = snapTarget || parseDropPortMeta(resolveDropPortElement(e));
    if (dropPort && isValidDropDirection(dragOriginPortType, connectionDrag.sourceNodeId, dropPort)) {
      const endpoints = resolveConnectionEndpoints(
        dragOriginPortType,
        connectionDrag.sourceNodeId,
        connectionDrag.sourcePort,
        dropPort
      );

      const sourceNode = items.find(i => i.id === endpoints.sourceNodeId);
      const targetNode = items.find(i => i.id === endpoints.targetNodeId);
      const validation = validateConnection(sourceNode, targetNode, endpoints.targetPort);
      if (!validation.valid) {
        showToast(validation.reason || '无效连线');
        resetConnectionDragState();
        return;
      }

      if (isDuplicateConnection(connections, endpoints)) {
        showToast('相同连线已存在', 'info');
        resetConnectionDragState();
        return;
      }

      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        sourceId: endpoints.sourceNodeId,
        targetId: endpoints.targetNodeId,
        sourcePort: endpoints.sourcePort,
        targetPort: endpoints.targetPort,
        lineStyle: currentLineStyle,
        animated: isAnimated,
      };
      pushHistory();
      updateConnections([...connections, newConnection]);

      const sourceMedia = getNodeMediaUrl(sourceNode);
      const sourceText = sourceNode ? (getItemContent(sourceNode) || getItemPrompt(sourceNode)) : undefined;
      const shouldSyncTarget =
        targetNode?.type === 'video-gen' ||
        targetNode?.type === 'image-gen' ||
        targetNode?.type === 'text-gen' ||
        targetNode?.type === 'storyboard' ||
        targetNode?.type === 'image-display' ||
        targetNode?.type === 'image-editor' ||
        targetNode?.type === 'video-display' ||
        targetNode?.type === 'video-editor';
      if (shouldSyncTarget && sourceNode && (sourceMedia || sourceText)) {
        updateItems(items.map(i =>
          i.id === endpoints.targetNodeId
            ? syncTargetFromSource(i, sourceNode, endpoints.targetPort)
            : i
        ));
      }
    } else {
      setNodeMenu({
        isOpen: true,
        x: e.clientX,
        y: e.clientY,
        canvasPoint: connectionDrag.currentPoint,
        sourceNodeId: connectionDrag.sourceNodeId,
        originPortType: dragOriginPortType,
        anchorPort: connectionDrag.sourcePort,
      });
    }

    resetConnectionDragState();
  }, [connectionDrag, dragOriginPortType, items, connections, currentLineStyle, isAnimated, showToast, pushHistory, updateConnections, updateItems, resetConnectionDragState]);

  const allowedNodeTypes = useMemo(() => {
    const anchorNode = items.find(i => i.id === nodeMenu.sourceNodeId);
    return getNodeMenuAllowedTypes(
      anchorNode,
      nodeMenu.originPortType,
      nodeMenu.anchorPort || 'input',
      getDefaultNodeSize
    );
  }, [items, nodeMenu.sourceNodeId, nodeMenu.originPortType, nodeMenu.anchorPort]);

  const portHints = useMemo(() => {
    const anchorNode = items.find(i => i.id === nodeMenu.sourceNodeId);
    return getNodeMenuPortHints(
      allowedNodeTypes,
      nodeMenu.originPortType,
      nodeMenu.anchorPort || 'input',
      anchorNode
    );
  }, [allowedNodeTypes, nodeMenu.originPortType, nodeMenu.anchorPort, items, nodeMenu.sourceNodeId]);

  return {
    connectionDrag,
    setConnectionDrag,
    dragOriginPortType,
    nodeMenu,
    closeNodeMenu,
    openNodeMenuAt,
    resetConnectionDragState,
    handlePortMouseDown,
    handleCreateNodeFromMenu,
    handleConnectionMouseUp,
    allowedNodeTypes,
    portHints,
  };
}
