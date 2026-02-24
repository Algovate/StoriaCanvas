import React, { useRef, useState, useCallback, useMemo, useEffect } from 'react';
import { useInfiniteCanvas } from '@/hooks/canvas/useInfiniteCanvas';
import { useCanvasHistory } from '@/hooks/canvas/useCanvasHistory';
import { DropPortMeta, useConnectionInteractions } from '@/hooks/interactions/useConnectionInteractions';
import { useSelectionBox } from '@/hooks/interactions/useSelectionBox';
import { useCanvasKeyboardShortcuts } from '@/hooks/interactions/useCanvasKeyboardShortcuts';
import { useNodeTransformInteractions } from '@/hooks/interactions/useNodeTransformInteractions';
import { useCanvasArrangeActions } from '@/hooks/interactions/useCanvasArrangeActions';
import { useGenerationHistory } from '@/hooks/generation/useGenerationHistory';
import { useRunGroup } from '@/hooks/generation/useRunGroup';
import { useCanvasPanels } from '@/hooks/canvas/useCanvasPanels';
import { CanvasItem, Point, NodeType, Connection, LineStyle, StoryboardShot, StoryboardItem } from '@/types';
import { CanvasItemComponent } from './CanvasItem';
import { Toolbar } from '@/components/toolbars/Toolbar';
import { MiniMap } from './MiniMap';
import { ConnectionLine } from './ConnectionLine';
import { CanvasConnections } from './CanvasConnections';
import { CanvasGroup } from './CanvasGroup';
import { NodeMenu } from '@/components/toolbars/NodeMenu';
import { ApiSettingsModal } from '@/components/modals/ApiSettingsModal';
import { ContextToolbar } from '@/components/toolbars/ContextToolbar';
import { GroupToolbar } from '@/components/toolbars/GroupToolbar';
import { NodeFullscreenOverlay } from '@/components/modals/NodeFullscreenOverlay';
import { HistoryPanel } from '@/components/panels/HistoryPanel';
import { AssetCreateModal } from '@/components/modals/AssetCreateModal';
import { NodeContextMenu } from '@/components/toolbars/NodeContextMenu';
import { WorkflowPanel } from '@/components/panels/WorkflowPanel';
import { WorkflowCreateModal } from '@/components/modals/WorkflowCreateModal';
import { ChatPanel } from '@/components/panels/ChatPanel';
import { LibraryPanel } from '@/components/panels/LibraryPanel';
import { CharacterCreateModal } from '@/components/modals/CharacterCreateModal';
import { SceneCreateModal } from '@/components/modals/SceneCreateModal';
import { useLibraryManager } from '@/hooks/libraries/useLibraryManager';
import { useLibraryEditorBindings } from '@/hooks/libraries/useLibraryEditorBindings';
import { useCanvasSelectionEdit } from '@/hooks/interactions/useCanvasSelectionEdit';
import { useContextToolbarActions } from '@/hooks/generation/useContextToolbarActions';
import { useCanvasContextMenuActions } from '@/hooks/interactions/useCanvasContextMenuActions';
import { useAssetCreationFlow } from '@/hooks/libraries/useAssetCreationFlow';
import { useMediaUploadToCanvas } from '@/hooks/libraries/useMediaUploadToCanvas';
import { useLibraryAssetInjection } from '@/hooks/libraries/useLibraryAssetInjection';
import { useCharacterInjection } from '@/hooks/libraries/useCharacterInjection';
import { useSceneInjection } from '@/hooks/libraries/useSceneInjection';
import { useWorkflowLibrary } from '@/hooks/libraries/useWorkflowLibrary';
import { useWorkflowModal } from '@/hooks/libraries/useWorkflowModal';
import { applyWorkflowToCanvas } from '@/lib/libraries/workflowLibrary';
import { initSeedream } from '@/services/seedream';
import { syncTargetFromSource } from '@/lib/canvas/connectionSync';
import { extractVideoGenInputs, shouldUpdateVideoGen, buildUpdatedVideoGen, composeVideoImageInputs } from '@/lib/utils/videoGenSync';
import { buildGuideLabelText } from '@/lib/canvas/alignmentGuideLabels';
import { getInputPortPosition, getOutputPortPosition } from '@/lib/canvas/portPosition';
import { createCanvasItem, getDefaultNodeSize } from '@/lib/nodes/nodeDefaults';
import {
  PUBLIC_ASSETS,
  inferCategoryFromItem,
  inferCoverFromItem,
} from '@/lib/libraries/assetsLibrary';
import './InfiniteCanvas.css';
import { FloatingChatButton } from '@/components/toolbars/FloatingChatButton';
import { getItemUrl, getItemThumbnail, getItemContent, getItemPrompt } from '@/lib/canvas/canvasItemHelpers';

interface InfiniteCanvasProps {
  items?: CanvasItem[];
  onItemsChange?: (items: CanvasItem[]) => void;
  connections?: Connection[];
  onConnectionsChange?: (connections: Connection[]) => void;
}

interface CanvasToast {
  message: string;
  type: 'error' | 'info';
}

interface CanvasContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  itemId: string | null;
}

type CanvasThemeColor = '#5B9DFF' | '#34D399' | '#F59E0B' | '#F472B6' | '#A78BFA';

interface CanvasSavePayload {
  version: 1;
  exportedAt: string;
  snapshot: {
    items: CanvasItem[];
    connections: Connection[];
  };
  view: {
    scale: number;
    offsetX: number;
    offsetY: number;
  };
  settings: {
    lineStyle: LineStyle;
    isAnimated: boolean;
    snapEnabled: boolean;
    snapThreshold: number;
    canvasName: string;
    themeColor: CanvasThemeColor;
  };
}

const DEFAULT_GROUP_FRAME_PADDING = 28;
const DEFAULT_GROUP_PADDING = {
  left: DEFAULT_GROUP_FRAME_PADDING,
  top: DEFAULT_GROUP_FRAME_PADDING,
  right: DEFAULT_GROUP_FRAME_PADDING,
  bottom: DEFAULT_GROUP_FRAME_PADDING,
} as const;

export const InfiniteCanvas: React.FC<InfiniteCanvasProps> = ({
  items: initialItems = [],
  onItemsChange,
  connections: initialConnections = [],
  onConnectionsChange,
}) => {
  const [containerSize, setContainerSize] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [minimapVisible, setMinimapVisible] = useState(true);
  const [groupFramePadding, setGroupFramePadding] = useState<Record<string, { left: number; top: number; right: number; bottom: number }>>({});
  const [items, setItems] = useState<CanvasItem[]>(() => initialItems);
  const [connections, setConnections] = useState<Connection[]>(initialConnections);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [toast, setToast] = useState<CanvasToast | null>(null);
  const [currentLineStyle, setCurrentLineStyle] = useState<LineStyle>('bezier');
  const [isAnimated, setIsAnimated] = useState<boolean>(false);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [snapThreshold, setSnapThreshold] = useState<number>(8);
  const [highlightConnections, setHighlightConnections] = useState<boolean>(false);
  const [canvasName, setCanvasName] = useState<string>('Untitled Canvas');
  const [isEditingCanvasName, setIsEditingCanvasName] = useState<boolean>(false);
  const [themeColor, setThemeColor] = useState<CanvasThemeColor>('#5B9DFF');
  const [forcePanMode, setForcePanMode] = useState<boolean>(false);
  const [fullscreenItemId, setFullscreenItemId] = useState<string | null>(null);
  const [isAddNodesPanelOpen, setIsAddNodesPanelOpen] = useState(false);
  const [addNodesPanelPosition, setAddNodesPanelPosition] = useState<{ x: number; y: number } | null>(null);
  const [motionMode, setMotionMode] = useState<'full' | 'lite' | 'reduced'>('full');

  const {
    showApiSettings,
    openApiSettings,
    closeApiSettings,
    showChatPanel,
    openChatPanel,
    closeChatPanel,
    historyPanelOpen,
    openHistoryPanel,
    closeHistoryPanel,
    libraryOpen,
    libraryInitialMode,
    openLibrary,
    closeLibrary,
    characterCreateModalOpen,
    openCharacterCreateModal,
    closeCharacterCreateModal,
    sceneCreateModalOpen,
    openSceneCreateModal,
    closeSceneCreateModal,
  } = useCanvasPanels();


  const showToast = useCallback((message: string, type: CanvasToast['type'] = 'error') => {
    setToast({ message, type });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  const libMgr = useLibraryManager({ onShowToast: showToast });

  const [copiedItem, setCopiedItem] = useState<CanvasItem | null>(null);
  const [contextMenuState, setContextMenuState] = useState<CanvasContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    itemId: null,
  });
  const [snapTarget, setSnapTarget] = useState<DropPortMeta | null>(null);

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3000);
    }
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [toast]);


  // API 设置模态框状态


  const highlightTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const openCanvasInputRef = useRef<HTMLInputElement | null>(null);
  const mediaUploadInputRef = useRef<HTMLInputElement | null>(null);
  const libraryEditorBindings = useLibraryEditorBindings({
    libMgr,
    openCharacterCreateModal,
    closeCharacterCreateModal,
    openSceneCreateModal,
    closeSceneCreateModal,
    mediaUploadInputRef,
  });
  const getGroupPadding = useCallback(
    (groupId: string) => groupFramePadding[groupId] || DEFAULT_GROUP_PADDING,
    [groupFramePadding]
  );

  const {
    selectionBox,
    beginSelection,
    updateSelection,
    finalizeSelection,
  } = useSelectionBox({ items, setSelectedIds });

  const {
    containerRef,
    viewport,
    isPanning,
    screenToCanvas,
    handleWheel,
    handlePanStart,
    setScale,
    setViewportState,
  } = useInfiniteCanvas({
    minScale: 0.1,
    maxScale: 1,
    initialScale: 1,
    forcePanMode,
  });

  // 更新单个项目
  const updateItem = useCallback((id: string, updates: Partial<CanvasItem>) => {
    setItems(prev => {
      const next = prev.map(item => (item.id === id ? { ...item, ...updates } as CanvasItem : item)) as CanvasItem[];

      // ...
      const mediaUrl =
        (updates as any).url ||
        (updates as any).thumbnail ||
        undefined;
      if (mediaUrl) {
        const targetConnections = connections.filter(conn => conn.sourceId === id);

        if (targetConnections.length > 0) {
          const sourceNode = next.find(item => item.id === id);
          if (!sourceNode) return next;
          return next.map(item => {
            const itemConnections = targetConnections.filter(conn => conn.targetId === item.id);
            if (itemConnections.length === 0) return item;

            return itemConnections.reduce(
              (acc, conn) => syncTargetFromSource(acc, sourceNode, conn.targetPort || 'input'),
              item
            );
          }) as CanvasItem[];
        }
      }
      // ...

      return next;
    });
  }, [connections]);

  // 更新 items
  const updateItems = useCallback((newItems: CanvasItem[]) => {
    setItems(newItems);
    onItemsChange?.(newItems);
  }, [onItemsChange]);

  // 更新连线
  const updateConnections = useCallback((newConnections: Connection[]) => {
    setConnections(newConnections);
    onConnectionsChange?.(newConnections);
  }, [onConnectionsChange]);

  // 根据当前连线实时同步生成节点输入，避免断线后残留“已连接”状态

  // ...

  // 根据当前连线实时同步生成节点输入，避免断线后残留“已连接”状态
  useEffect(() => {
    setItems(prev => {
      const sourceMediaById = new Map<string, string>();
      const sourceTextById = new Map<string, string>();
      prev.forEach(item => {
        const media = getItemUrl(item) || getItemThumbnail(item);
        if (media) sourceMediaById.set(item.id, media);
        const textSeed = getItemContent(item) || getItemPrompt(item);
        if (textSeed) sourceTextById.set(item.id, textSeed);
      });

      let changed = false;
      const next = prev.map(item => {
        if (item.type !== 'image-gen' && item.type !== 'video-gen' && item.type !== 'text-gen') return item;

        const inbound = connections.filter(conn => conn.targetId === item.id);


        if (item.type === 'image-gen') {
          // Accumulate all connected images
          const imageRefs: string[] = [];

          inbound.forEach(conn => {
            const media = sourceMediaById.get(conn.sourceId);
            if (!media) return;
            // image-gen currently only has 'input' port for source images
            if (!conn.targetPort || conn.targetPort === 'input') {
              imageRefs.push(media);
            }
          });

          const uniqueRefs = Array.from(new Set(imageRefs));
          const prevRefs = item.inputImages?.map(img => img.url) || [];

          // Check if changed
          const refsChanged =
            prevRefs.length !== uniqueRefs.length ||
            !prevRefs.every((url, idx) => url === uniqueRefs[idx]);

          // Also check text seed for prompt mapping
          const refConn = inbound.find(conn => !conn.targetPort || conn.targetPort === 'input');
          const seed = refConn ? sourceTextById.get(refConn.sourceId) : undefined;

          const firstImage = uniqueRefs[0];
          const prevPrimaryImage = prevRefs[0];

          if (!refsChanged && (prevPrimaryImage === firstImage) && (item.prompt === seed || !seed)) {
            return item;
          }

          changed = true;
          return {
            ...item,
            inputImages: uniqueRefs.map((url, index) => ({ id: `img-${index}`, url })),
            ...(seed ? { prompt: seed } : {}),
            sourceId: refConn?.sourceId, // Keep tracking primary source ID if needed
          };
        }

        if (item.type === 'text-gen') {
          // Accumulate inputs
          const inboundConns = connections.filter(c => c.targetId === item.id);
          let nextPrompt: string | undefined = undefined;


          let nextInputVideoUrl: string | undefined;
          const nextInputImages: string[] = [];



          inboundConns.forEach(conn => {
            const sid = conn.sourceId;
            // Sync prompt from first available source
            // Priority: direct text connection > first connection
            const textRaw = sourceTextById.get(sid);
            if (textRaw && !nextPrompt) {
              nextPrompt = textRaw;
            }

            const media = sourceMediaById.get(sid);
            if (media) {
              // Check if video
              // We need to know source type, but we only have map of IDs.
              // Let's find source item from prev.
              const sourceItem = prev.find(i => i.id === sid);
              const isVideo = sourceItem && (sourceItem.type.startsWith('video') || sourceItem.type === 'video');



              if (isVideo) {
                if (!nextInputVideoUrl) nextInputVideoUrl = media;
              } else {
                nextInputImages.push(media);
              }
            }
          });

          // If no prompt found from connections, keep existing if it matches a disconnected source? 
          // Current logic: item.prompt === seed. 
          // Let's preserve existing logic: if prompt matches one of sources, keep it? 
          // Actually, let's just use what we found. If undefined, we might clear it if it was synced.
          // But user might have edited it. 
          // The old logic: `const seed = refConn ? ...`. `const samePrompt = (item.prompt || undefined) === seed`.
          // If user edited prompt, `item.prompt` != `seed`, so we might NOT overlap it?
          // Wait, `samePrompt` check:
          // if (samePrompt && sameSource) return item;
          // output: prompt: seed
          // This implies it *always* overwrites prompt with seed if they differ? 
          // No, only if `samePrompt` is false, it returns `prompt: seed`.
          // So it ALWAYS overrides user input? That sounds annoying. 
          // But `text-gen` usually takes prompt from input.
          // Let's stick to syncing media primarily.

          // Re-evaluate prompt logic to match existing single-source logic but support media.
          // Fallback to primary connection for prompt.
          const refConn = inboundConns.find(conn => !conn.targetPort || conn.targetPort === 'input');
          const seed = refConn ? sourceTextById.get(refConn.sourceId) : undefined;
          const primarySourceId = refConn ? refConn.sourceId : undefined;

          // Media update check
          const vidChanged = item.inputVideoUrl !== nextInputVideoUrl;

          const prevImages = item.inputImages?.map(i => i.url) || [];
          const uniqueImages = Array.from(new Set(nextInputImages));
          const listChanged = prevImages.length !== uniqueImages.length || !prevImages.every((u, i) => u === uniqueImages[i]);

          const promptChanged = item.prompt !== seed; // If we enforce sync

          // If nothing changed, return item
          // Note: we only override prompt if it matches seed logic (or strictly syncing).
          // The previous code: `return { ...item, prompt: seed }`. It ENFORCES sync.

          // To be safe and consistent with previous behavior:
          if (!vidChanged && !listChanged && !promptChanged && item.sourceId === primarySourceId) {
            return item;
          }

          changed = true;
          return {
            ...item,
            sourceId: primarySourceId,
            prompt: seed, // Enforcing sync as per original logic
            inputVideoUrl: nextInputVideoUrl,
            inputImages: uniqueImages.map((url, i) => ({ id: `img-${i}`, url })),
          };
        }

        // video-gen: Mixed inputs (Image, Video, Audio)
        const inputs = extractVideoGenInputs(inbound, prev, sourceMediaById);

        // Check for text prompt sync
        const refConn = inbound.find(conn => !conn.targetPort || conn.targetPort === 'input');
        const seedText = refConn ? sourceTextById.get(refConn.sourceId) : undefined;

        if (!shouldUpdateVideoGen(item, inputs, seedText)) {
          return item;
        }

        changed = true;
        return buildUpdatedVideoGen(item, inputs, seedText);

      });

      return changed ? next : prev;
    });
  }, [connections]);

  const {
    historyStats,
    cloneSnapshot,
    currentSnapshot,
    pushHistorySnapshot,
    pushHistory,
    undo,
    redo,
  } = useCanvasHistory({
    items,
    connections,
    setItems,
    setConnections,
    onItemsChange,
    onConnectionsChange,
    onAfterRestore: () => setSelectedConnectionId(null),
  });



  const { addHistoryItem } = useGenerationHistory();

  const handleCreateNodeFromChat = useCallback((node: CanvasItem) => {
    setItems(prev => [...prev, node]);
    setToast({ message: 'Node created from Chat', type: 'info' });
  }, []);

  const handleNodeCompleted = useCallback((item: CanvasItem) => {
    if (item.type !== 'image-gen' && item.type !== 'video-gen' && item.type !== 'text-gen') return;

    let resultUrl: string | undefined;
    let content: string | undefined;

    if (item.type === 'text-gen') {
      content = item.content;
    } else {
      resultUrl = item.url;
    }

    if (!resultUrl && !content) return;

    addHistoryItem({
      type: item.type,
      prompt: item.prompt,
      resultUrl,
      content, // for text-gen
      thumbnail: getItemThumbnail(item) || getItemUrl(item), // fallback to url using helpers
      nodeId: item.id,
    });
  }, [addHistoryItem]);

  const groupRun = useRunGroup({ items, connections, updateItem, showToast, onNodeCompleted: handleNodeCompleted });
  const workflowLib = useWorkflowLibrary();

  // 添加新项目
  const addItem = useCallback((
    type: NodeType,
    extras: Partial<CanvasItem> = {},
    position?: Point
  ) => {
    pushHistory();
    const pos = position || screenToCanvas({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    const newItem: CanvasItem = createCanvasItem({
      id: `item-${Date.now()}`,
      type,
      center: pos,
      zIndex: items.length,
      extras,
    });

    updateItems([...items, newItem]);
    setSelectedIds([newItem.id]);
    return newItem;
  }, [items, screenToCanvas, updateItems, pushHistory]);
  const { handleUploadMediaFile } = useMediaUploadToCanvas({
    addItem: (type) => addItem(type),
    updateItem,
    showToast,
  });

  const {
    connectionDrag,
    setConnectionDrag,
    dragOriginPortType,
    nodeMenu,
    closeNodeMenu,
    handlePortMouseDown,
    handleCreateNodeFromMenu,
    handleConnectionMouseUp,
    allowedNodeTypes,
    portHints,
    resetConnectionDragState,
  } = useConnectionInteractions({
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
  });

  const { injectCharacter } = useCharacterInjection({
    items,
    selectedIds,
    addItem,
    updateItem,
    setConnections,
    currentLineStyle,
    closeLibrary,
    showToast,
  });

  const { injectScene } = useSceneInjection({
    items,
    selectedIds,
    addItem,
    updateItem,
    setConnections,
    currentLineStyle,
    closeLibrary,
    showToast,
  });

  // 重置抓取状态时也重置吸附
  useEffect(() => {
    if (!connectionDrag.isActive) {
      setSnapTarget(null);
    }
  }, [connectionDrag.isActive]);

  const {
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
  } = useNodeTransformInteractions({
    items,
    selectedIds,
    isPanning,
    snapEnabled,
    snapThreshold,
    selectionBoxActive: selectionBox.isActive,
    connectionDragActive: connectionDrag.isActive,
    screenToCanvas,
    updateItems,
    setSelectedIds,
    setSelectedConnectionId,
    cloneSnapshot,
    currentSnapshot,
    pushHistorySnapshot,
    getGroupFramePadding: getGroupPadding,
    onGroupFramePaddingChange: (groupId, padding) => {
      setGroupFramePadding(prev => ({ ...prev, [groupId]: padding }));
    },
  });

  const splitToDisplayNode = useCallback((sourceNodeId: string) => {
    const sourceNode = items.find(i => i.id === sourceNodeId);
    if (!sourceNode) return;
    if (
      sourceNode.type !== 'image-gen' &&
      sourceNode.type !== 'video-gen' &&
      sourceNode.type !== 'image-display' &&
      sourceNode.type !== 'image-editor' &&
      sourceNode.type !== 'image'
    ) return;

    const expectedDisplayType: NodeType =
      sourceNode.type === 'video-gen'
        ? 'video-display'
        : 'image-display';
    const existedDisplayConn = connections.find(conn => {
      if (conn.sourceId !== sourceNode.id) return false;
      const target = items.find(i => i.id === conn.targetId);
      return target?.type === expectedDisplayType;
    });

    if (existedDisplayConn) {
      setSelectedIds([existedDisplayConn.targetId]);
      setSelectedConnectionId(null);
      showToast('已存在显示节点，已定位', 'info');
      return;
    }

    pushHistory();

    const displayType: NodeType = expectedDisplayType;
    const { width, height } = getDefaultNodeSize(displayType);

    const newNode: CanvasItem = {
      id: `item-${Date.now()}`,
      type: displayType,
      x: sourceNode.x + sourceNode.width + 80,
      y: sourceNode.y + Math.max(0, (sourceNode.height - height) / 2),
      width,
      height,
      zIndex: items.length,
      ports: { source: ['output'], target: ['input'] },
      ...(sourceNode.url ? { url: sourceNode.url } : {}),
      ...(sourceNode.thumbnail ? { thumbnail: sourceNode.thumbnail } : sourceNode.url ? { thumbnail: sourceNode.url } : {}),
      ...((sourceNode as any).imageUrls && (sourceNode as any).imageUrls.length > 0 ? { imageUrls: (sourceNode as any).imageUrls, imageActiveIndex: (sourceNode as any).imageActiveIndex ?? 0, imageCollapsed: (sourceNode as any).imageCollapsed ?? true } : {}),
    } as any;

    const newConnection: Connection = {
      id: `conn-${Date.now()}`,
      sourceId: sourceNode.id,
      targetId: newNode.id,
      sourcePort: 'output',
      targetPort: 'input',
      lineStyle: currentLineStyle,
      animated: isAnimated,
    };

    updateItems([...items, newNode]);
    updateConnections([...connections, newConnection]);
    setSelectedIds([newNode.id]);
  }, [items, connections, currentLineStyle, isAnimated, updateItems, updateConnections, pushHistory, showToast]);

  /* ─── Storyboard → Video-Gen node creation ─── */
  const createShotVideoNode = useCallback((storyboardItemId: string, shot: StoryboardShot) => {
    const sbNode = items.find(i => i.id === storyboardItemId);
    if (!sbNode) return;

    pushHistory();

    const { width } = getDefaultNodeSize('video-gen');
    const newNode: CanvasItem = createCanvasItem({
      id: `item-${Date.now()}`,
      type: 'video-gen',
      center: {
        x: sbNode.x + sbNode.width + 120 + width / 2,
        y: sbNode.y + sbNode.height / 2,
      },
      zIndex: items.length,
      extras: {
        label: `Shot #${shot.shotNumber} · ${shot.sceneLabel}`,
        prompt: shot.visualDescription || shot.contentDescription || '',
        ...(shot.firstFrameImage
          ? composeVideoImageInputs(shot.firstFrameImage, [], `shot-${shot.id}`)
          : {}),
      },
    });

    const newConnection: Connection = {
      id: `conn-${Date.now()}`,
      sourceId: storyboardItemId,
      targetId: newNode.id,
      sourcePort: 'output',
      targetPort: 'input',
      lineStyle: currentLineStyle,
      animated: isAnimated,
    };

    // Write videoNodeId back to the storyboard shot
    const sbShots = (sbNode as StoryboardItem).storyboardShots || [];
    const updatedShots = sbShots.map((s: StoryboardShot) =>
      s.id === shot.id ? { ...s, videoNodeId: newNode.id, videoStatus: 'idle' as const } : s
    );

    updateItems([...items.map(it =>
      it.id === storyboardItemId ? { ...it, storyboardShots: updatedShots } : it
    ), newNode]);
    updateConnections([...connections, newConnection]);
    setSelectedIds([newNode.id]);
    showToast(`Video node created for Shot #${shot.shotNumber}`, 'info');
  }, [items, connections, currentLineStyle, isAnimated, updateItems, updateConnections, pushHistory, showToast]);

  const batchCreateShotVideoNodes = useCallback((storyboardItemId: string, shots: StoryboardShot[]) => {
    const sbNode = items.find(i => i.id === storyboardItemId);
    if (!sbNode || shots.length === 0) return;

    pushHistory();

    const { width, height } = getDefaultNodeSize('video-gen');
    const newNodes: CanvasItem[] = [];
    const newConns: Connection[] = [];
    const videoIdMap = new Map<string, string>();

    shots.forEach((shot, idx) => {
      const ts = Date.now() + idx;
      const node = createCanvasItem({
        id: `item-${ts}`,
        type: 'video-gen',
        center: {
          x: sbNode.x + sbNode.width + 120 + width / 2,
          y: sbNode.y + sbNode.height + 20 + idx * (height + 20) + height / 2,
        },
        zIndex: items.length + idx,
        extras: {
          label: `Shot #${shot.shotNumber} · ${shot.sceneLabel}`,
          prompt: shot.visualDescription || shot.contentDescription || '',
          ...(shot.firstFrameImage
            ? composeVideoImageInputs(shot.firstFrameImage, [], `shot-${shot.id}`)
            : {}),
        },
      });
      newNodes.push(node);
      videoIdMap.set(shot.id, node.id);

      newConns.push({
        id: `conn-${ts}`,
        sourceId: storyboardItemId,
        targetId: node.id,
        sourcePort: 'output',
        targetPort: 'input',
        lineStyle: currentLineStyle,
        animated: isAnimated,
      });
    });

    const sbShots = (sbNode as StoryboardItem).storyboardShots || [];
    const updatedShots = sbShots.map((s: StoryboardShot) => {
      const vid = videoIdMap.get(s.id);
      return vid ? { ...s, videoNodeId: vid, videoStatus: 'idle' as const } : s;
    });

    updateItems([
      ...items.map(it =>
        it.id === storyboardItemId ? { ...it, storyboardShots: updatedShots } : it
      ),
      ...newNodes,
    ]);
    updateConnections([...connections, ...newConns]);
    setSelectedIds(newNodes.map(n => n.id));
    showToast(`${newNodes.length} video nodes created`, 'info');
  }, [items, connections, currentLineStyle, isAnimated, updateItems, updateConnections, pushHistory, showToast]);

  const emitProcessedImageResult = useCallback((sourceNodeId: string, imageUrl: string) => {
    if (!imageUrl) return;
    const sourceNode = items.find(i => i.id === sourceNodeId);
    if (!sourceNode) return;
    if (sourceNode.type !== 'image-display' && sourceNode.type !== 'image-editor' && sourceNode.type !== 'image') return;

    pushHistory();

    const expectedDisplayType: NodeType = 'image-display';

    let nextItems = [...items];
    let nextConnections = [...connections];
    let targetNodeId: string;

    const existingTargetNode = items.find(i =>
      (i.type === 'image-display' || i.type === 'image-editor') &&
      connections.some(c => c.sourceId === sourceNodeId && c.targetId === i.id)
    );

    if (existingTargetNode) {
      targetNodeId = existingTargetNode.id;
    } else {
      const { width, height } = getDefaultNodeSize(expectedDisplayType);
      const newNode: CanvasItem = {
        id: `item-${Date.now()}`,
        type: expectedDisplayType,
        x: sourceNode.x + sourceNode.width + 80,
        y: sourceNode.y + Math.max(0, (sourceNode.height - height) / 2),
        width,
        height,
        zIndex: items.length,
        ports: { source: ['output'], target: ['input'] },
      } as any;

      (newNode as any).status = 'idle';
      (newNode as any).progress = 0;
      (newNode as any).sourceId = sourceNode.id;
      (newNode as any).prompt = sourceNode.prompt;
      nextItems.push(newNode);
      targetNodeId = newNode.id;

      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        sourceId: sourceNode.id,
        targetId: newNode.id,
        sourcePort: 'output',
        targetPort: 'input',
        lineStyle: currentLineStyle,
        animated: isAnimated,
      };
      nextConnections.push(newConnection);
    }


    nextItems = nextItems.map(item => (
      item.id === targetNodeId
        ? {
          ...item,
          sourceId: sourceNode.id,
          url: imageUrl,
          thumbnail: imageUrl,
          imageUrls: Array.from(new Set([...((item as any).imageUrls || []), imageUrl])),
          imageActiveIndex: Math.max(0, Array.from(new Set([...((item as any).imageUrls || []), imageUrl])).length - 1),
          imageCollapsed: ((item as any).imageCollapsed ?? true),
          prompt: sourceNode.prompt || (item as any).prompt,
          status: 'completed',
          progress: 100,
        }
        : item
    ));

    updateConnections(nextConnections);
    updateItems(nextItems);
    setSelectedIds([targetNodeId]);
    setSelectedConnectionId(null);
  }, [items, connections, pushHistory, currentLineStyle, isAnimated, updateConnections, updateItems]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    setContextMenuState(prev => ({ ...prev, isOpen: false }));
    if (forcePanMode && e.button === 0) {
      handlePanStart(e);
      return;
    }

    if (e.button === 0 && !e.altKey) {
      const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });

      // 点击组内空白区域：直接选中组
      let bestHitGroup: { itemIds: string[]; area: number } | null = null;
      const grouped = new Map<string, CanvasItem[]>();
      items.forEach(item => {
        if (!item.groupId) return;
        const list = grouped.get(item.groupId) || [];
        list.push(item);
        grouped.set(item.groupId, list);
      });

      for (const [groupId, groupItems] of grouped.entries()) {
        if (groupItems.length < 2) continue;
        const padding = getGroupPadding(groupId);
        const minX = Math.min(...groupItems.map((item: CanvasItem) => item.x)) - padding.left;
        const minY = Math.min(...groupItems.map((item: CanvasItem) => item.y)) - padding.top;
        const maxX = Math.max(...groupItems.map((item: CanvasItem) => item.x + item.width)) + padding.right;
        const maxY = Math.max(...groupItems.map((item: CanvasItem) => item.y + item.height)) + padding.bottom;

        if (
          canvasPoint.x >= minX &&
          canvasPoint.x <= maxX &&
          canvasPoint.y >= minY &&
          canvasPoint.y <= maxY
        ) {
          const area = (maxX - minX) * (maxY - minY);
          if (!bestHitGroup || area < bestHitGroup.area) {
            bestHitGroup = { itemIds: groupItems.map((item: CanvasItem) => item.id), area };
          }
        }
      }

      if (bestHitGroup) {
        setSelectedIds(bestHitGroup.itemIds);
        setSelectedConnectionId(null);
        closeNodeMenu();
        return;
      }

      beginSelection(canvasPoint);
      setSelectedIds([]);
      setSelectedConnectionId(null);
      closeNodeMenu();
      return;
    }

    handlePanStart(e);
  }, [forcePanMode, handlePanStart, screenToCanvas, closeNodeMenu, beginSelection, items, getGroupPadding]);

  // 鼠标移动（拖拽项目或连线）
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (selectionBox.isActive) {
      const canvasPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
      updateSelection(canvasPoint);
    } else if (connectionDrag.isActive) {
      // 拖拽连线
      const cursorPoint = screenToCanvas({ x: e.clientX, y: e.clientY });
      let nextPoint = cursorPoint;
      let nextSnapTarget: DropPortMeta | null = null;

      // 磁吸计算
      const SNAP_DISTANCE = 50;
      let minDistance = SNAP_DISTANCE;

      // 遍历所有可能的端口
      items.forEach(item => {
        if (item.id === connectionDrag.sourceNodeId) return; // 跳过源节点

        // 如果从输出端口拖出，寻找其他节点的输入端口
        if (dragOriginPortType === 'source') {
          // 简单的输入端口检测逻辑
          const targetPorts = ['input']; // 通用输入
          if (item.type === 'video-gen') {
            targetPorts.push('first_frame', 'last_frame', 'reference_image');
          }

          targetPorts.forEach(portName => {
            // 这里应该检查端口是否存在于节点上，为了简化先假设存在
            // 实际应该根据 item.type 判断有哪些端口
            // 优化：使用 CanvasItemComponent 中的逻辑或配置
            if (item.type === 'image-gen' && portName !== 'input') return;
            if (item.type === 'text-gen' && portName !== 'input') return;
            // ...更多类型检查

            const portPos = getInputPortPosition(item, portName);
            const dist = Math.sqrt(
              Math.pow(portPos.x - cursorPoint.x, 2) +
              Math.pow(portPos.y - cursorPoint.y, 2)
            );

            if (dist < minDistance) {
              minDistance = dist;
              nextPoint = portPos;
              nextSnapTarget = {
                nodeId: item.id,
                port: portName,
                portType: 'target',
              };
            }
          });
        }
        // 如果从输入端口拖出（反向），寻找其他节点的输出端口
        else {
          const portPos = getOutputPortPosition(item);
          const dist = Math.sqrt(
            Math.pow(portPos.x - cursorPoint.x, 2) +
            Math.pow(portPos.y - cursorPoint.y, 2)
          );

          if (dist < minDistance) {
            minDistance = dist;
            nextPoint = portPos;
            nextSnapTarget = {
              nodeId: item.id,
              port: 'output',
              portType: 'source',
            };
          }
        }
      });

      setSnapTarget(nextSnapTarget);
      setConnectionDrag(prev => ({ ...prev, currentPoint: nextPoint }));
    } else {
      handleTransformMouseMove(e);
    }
  }, [selectionBox.isActive, connectionDrag, screenToCanvas, updateSelection, setConnectionDrag, handleTransformMouseMove, items, dragOriginPortType]);

  // 结束拖拽
  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (connectionDrag.isActive) {
      handleConnectionMouseUp(e);
    }
    finalizeTransformInteraction();
  }, [connectionDrag.isActive, handleConnectionMouseUp, finalizeTransformInteraction]);

  // 监听全局鼠标释放
  useEffect(() => {
    if (connectionDrag.isActive || draggingId || resizing || groupResizing) {
      window.addEventListener('mouseup', handleMouseUp);
      return () => window.removeEventListener('mouseup', handleMouseUp);
    }
  }, [connectionDrag.isActive, draggingId, resizing, groupResizing, handleMouseUp]);

  useEffect(() => {
    if (!selectionBox.isActive) return;
    const onWindowMouseUp = (e: MouseEvent) => finalizeSelection(e.shiftKey);
    window.addEventListener('mouseup', onWindowMouseUp);
    return () => window.removeEventListener('mouseup', onWindowMouseUp);
  }, [selectionBox.isActive, finalizeSelection]);

  // 选择连线
  const selectConnection = useCallback((connectionId: string) => {
    setSelectedConnectionId(connectionId);
    setSelectedIds([]);
  }, []);

  // 切换连线动画：立即同步当前画布中所有连线
  const handleToggleAnimation = useCallback(() => {
    pushHistory();
    const nextAnimated = !isAnimated;
    setIsAnimated(nextAnimated);
    updateConnections(
      connections.map(conn => ({ ...conn, animated: nextAnimated }))
    );
    setHighlightConnections(true);

    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightConnections(false);
      highlightTimerRef.current = null;
    }, 700);
  }, [isAnimated, connections, updateConnections, pushHistory]);

  const {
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
  } = useCanvasArrangeActions({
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
  });

  const selectedItems = useMemo(
    () => items.filter(item => selectedIds.includes(item.id)),
    [items, selectedIds]
  );
  const fullscreenItem = useMemo(
    () => (fullscreenItemId ? items.find(item => item.id === fullscreenItemId) || null : null),
    [items, fullscreenItemId]
  );
  const { handleEditSelection } = useCanvasSelectionEdit({
    selectedItems,
    myCharacters: libMgr.charLib.myCharacters,
    publicCharacters: libMgr.charLib.publicCharacters,
    myScenes: libMgr.sceneLib.myScenes,
    publicScenes: libMgr.sceneLib.publicScenes,
    onEditCharacter: libraryEditorBindings.openCharacterEdit,
    onEditScene: libraryEditorBindings.openSceneEdit,
  });

  const groupBounds = useMemo(() => {
    const byGroup = new Map<string, CanvasItem[]>();
    items.forEach(item => {
      if (!item.groupId) return;
      const list = byGroup.get(item.groupId) || [];
      list.push(item);
      byGroup.set(item.groupId, list);
    });

    return Array.from(byGroup.entries())
      .filter(([, groupItems]) => groupItems.length > 1)
      .map(([groupId, groupItems]) => {
        const padding = getGroupPadding(groupId);
        const minX = Math.min(...groupItems.map(item => item.x)) - padding.left;
        const minY = Math.min(...groupItems.map(item => item.y)) - padding.top;
        const maxX = Math.max(...groupItems.map(item => item.x + item.width)) + padding.right;
        const maxY = Math.max(...groupItems.map(item => item.y + item.height)) + padding.bottom;
        return {
          groupId,
          itemIds: groupItems.map(item => item.id),
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
          // Use the color from the first item that has one, or undefined
          color: groupItems.find(i => i.groupColor)?.groupColor,
        };
      });
  }, [items, getGroupPadding]);

  const activeGroup = useMemo(() => {
    if (selectedIds.length === 0) return null;
    const selectedSet = new Set(selectedIds);
    const selectedWithGroup = items.filter(item => selectedSet.has(item.id) && !!item.groupId);
    if (selectedWithGroup.length === 0) return null;
    const groupId = selectedWithGroup[0].groupId;
    if (!groupId) return null;
    if (!selectedWithGroup.every(item => item.groupId === groupId)) return null;
    const group = groupBounds.find(g => g.groupId === groupId);
    if (!group) return null;
    const groupSet = new Set(group.itemIds);
    if (groupSet.size !== selectedSet.size) return null;
    for (const id of selectedSet) {
      if (!groupSet.has(id)) return null;
    }
    return group;
  }, [selectedIds, items, groupBounds]);

  // ----- Workflow handlers (must be after activeGroup) -----
  const {
    isOpen: wfModalOpen,
    mode: wfModalMode,
    defaults: wfModalDefaults,
    templates: wfModalTemplates,
    setIsOpen: setWfModalOpen,
    handleCreateWorkflow,
    handleUpdateWorkflow,
    handleSubmit: handleWorkflowModalSubmit,
  } = useWorkflowModal({
    activeGroup,
    items,
    connections,
    workflowLib,
    onSuccess: (msg) => showToast(msg, 'info'),
    onError: (msg) => showToast(msg, 'error'),
    onWorkflowCreated: (wf, _groupItems) => {
      pushHistory();
      updateItems(items.map(item =>
        activeGroup!.itemIds.includes(item.id) ? { ...item, workflowId: wf.id } : item,
      ));
    },
    onWorkflowUpdated: () => {
      // No specific canvas update needed for update, but could refresh if needed
    },
  });

  const handleApplyWorkflow = useCallback((wf: import('@/types/workflow').Workflow) => {
    pushHistory();
    const center = screenToCanvas({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    const { items: newItems, connections: newConns } = applyWorkflowToCanvas(wf, { x: center.x - 200, y: center.y - 100 });
    updateItems([...items, ...newItems]);
    updateConnections([...connections, ...newConns]);
    setSelectedIds(newItems.map(i => i.id));
    workflowLib.closePanel();
    showToast(`Applied workflow "${wf.name}"`, 'info');
  }, [pushHistory, screenToCanvas, items, connections, updateItems, updateConnections, setSelectedIds, workflowLib, showToast]);

  const contextToolbarPlacement = useMemo<'above' | 'below'>(() => {
    if (selectedItems.length === 1) {
      const t = selectedItems[0].type;
      if (t === 'image-display' || t === 'image-editor' || t === 'video-display' || t === 'video-editor') {
        return 'below';
      }
    }
    return 'above';
  }, [selectedItems]);

  const contextAnchor = useMemo(() => {
    if (selectedItems.length === 0) return null;
    const minX = Math.min(...selectedItems.map(item => item.x));
    const minY = Math.min(...selectedItems.map(item => item.y));
    const maxX = Math.max(...selectedItems.map(item => item.x + item.width));
    const maxY = Math.max(...selectedItems.map(item => item.y + item.height));
    return {
      x: (minX + maxX) / 2,
      y: contextToolbarPlacement === 'above' ? minY : maxY,
    };
  }, [selectedItems, contextToolbarPlacement]);

  const visibleCanvasBounds = useMemo(() => {
    const rect = containerRef.current?.getBoundingClientRect();
    const viewWidth = rect?.width ?? containerSize.width;
    const viewHeight = rect?.height ?? containerSize.height;
    return {
      minX: (-viewport.offsetX) / viewport.scale,
      minY: (-viewport.offsetY) / viewport.scale,
      maxX: (viewWidth - viewport.offsetX) / viewport.scale,
      maxY: (viewHeight - viewport.offsetY) / viewport.scale,
    };
  }, [containerRef, viewport, containerSize.width, containerSize.height]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize({ width: rect.width, height: rect.height });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  const handleMiniMapCenterChange = useCallback((centerX: number, centerY: number) => {
    setViewportState(prev => ({
      ...prev,
      offsetX: containerSize.width / 2 - centerX * prev.scale,
      offsetY: containerSize.height / 2 - centerY * prev.scale,
    }));
  }, [containerSize.width, containerSize.height, setViewportState]);

  const resetViewToFitNodes = useCallback(() => {
    const viewWidth = Math.max(1, containerSize.width);
    const viewHeight = Math.max(1, containerSize.height);

    if (items.length === 0) {
      setViewportState({
        scale: 1,
        offsetX: 0,
        offsetY: 0,
      });
      return;
    }

    const minX = Math.min(...items.map(item => item.x));
    const minY = Math.min(...items.map(item => item.y));
    const maxX = Math.max(...items.map(item => item.x + item.width));
    const maxY = Math.max(...items.map(item => item.y + item.height));

    const contentWidth = Math.max(1, maxX - minX);
    const contentHeight = Math.max(1, maxY - minY);
    const padding = 80;
    const fitScale = Math.min(
      (viewWidth - padding * 2) / contentWidth,
      (viewHeight - padding * 2) / contentHeight
    );
    const nextScale = Math.max(0.1, Math.min(1, fitScale));

    const centerX = minX + contentWidth / 2;
    const centerY = minY + contentHeight / 2;

    setViewportState({
      scale: nextScale,
      offsetX: viewWidth / 2 - centerX * nextScale,
      offsetY: viewHeight / 2 - centerY * nextScale,
    });
  }, [items, containerSize.width, containerSize.height, setViewportState]);

  const clamp = useCallback((value: number, min: number, max: number) => {
    return Math.max(min, Math.min(max, value));
  }, []);

  const handleCanvasDoubleClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('.canvas-item, .dock-toolbar, .dock-panel, .context-toolbar, .group-toolbar, .minimap, .node-menu, .asset-library-panel, .asset-create-modal, .node-context-menu')) {
      return;
    }
    // Double click on empty canvas opens Add Nodes panel
    // Offset slightly so it doesn't appear directly under cursor
    setAddNodesPanelPosition({ x: e.clientX, y: e.clientY });
    setIsAddNodesPanelOpen(true);
  }, []);

  const triggerOpenCanvas = useCallback(() => {
    openCanvasInputRef.current?.click();
  }, []);

  const triggerUploadMedia = useCallback(() => {
    mediaUploadInputRef.current?.click();
  }, []);

  const handleSaveCanvas = useCallback(() => {
    const payload: CanvasSavePayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      snapshot: cloneSnapshot(currentSnapshot()),
      view: {
        scale: viewport.scale,
        offsetX: viewport.offsetX,
        offsetY: viewport.offsetY,
      },
      settings: {
        lineStyle: currentLineStyle,
        isAnimated,
        snapEnabled,
        snapThreshold,
        canvasName,
        themeColor,
      },
    };

    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dt = new Date();
    const pad = (value: number) => String(value).padStart(2, '0');
    const filename = `storia-canvas-${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}-${pad(dt.getHours())}${pad(dt.getMinutes())}${pad(dt.getSeconds())}.json`;

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('画布已保存到本地文件', 'info');
  }, [cloneSnapshot, currentSnapshot, currentLineStyle, isAnimated, snapEnabled, snapThreshold, canvasName, themeColor, viewport, showToast]);

  const handleOpenCanvasFile = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<CanvasSavePayload> & {
        items?: CanvasItem[];
        connections?: Connection[];
        viewport?: { scale?: number; offsetX?: number; offsetY?: number };
      };

      const rawItems = Array.isArray(parsed.snapshot?.items)
        ? parsed.snapshot.items
        : Array.isArray(parsed.items)
          ? parsed.items
          : null;
      const rawConnections = Array.isArray(parsed.snapshot?.connections)
        ? parsed.snapshot.connections
        : Array.isArray(parsed.connections)
          ? parsed.connections
          : null;

      if (!rawItems || !rawConnections) {
        showToast('文件内容无效：缺少 items 或 connections', 'error');
        return;
      }

      const validLineStyles = new Set<LineStyle>(['solid', 'dashed', 'dotted', 'bezier', 'step']);
      const nextItems = rawItems
        .filter(item => item && typeof item.id === 'string');
      const nextConnections = rawConnections
        .filter(conn => conn && typeof conn.sourceId === 'string' && typeof conn.targetId === 'string')
        .map((conn, idx) => ({
          ...conn,
          id: conn.id || `conn-import-${Date.now()}-${idx}`,
          lineStyle: validLineStyles.has(conn.lineStyle) ? conn.lineStyle : 'bezier',
        }));

      pushHistory();
      updateItems(nextItems);
      updateConnections(nextConnections);
      setSelectedIds([]);
      setSelectedConnectionId(null);
      closeNodeMenu();
      resetConnectionDragState();

      const view = parsed.view || parsed.viewport;
      if (view && Number.isFinite(view.scale) && Number.isFinite(view.offsetX) && Number.isFinite(view.offsetY)) {
        setViewportState({
          scale: clamp(view.scale as number, 0.1, 1),
          offsetX: view.offsetX as number,
          offsetY: view.offsetY as number,
        });
      }

      if (parsed.settings?.lineStyle && validLineStyles.has(parsed.settings.lineStyle)) {
        setCurrentLineStyle(parsed.settings.lineStyle);
      }
      if (typeof parsed.settings?.isAnimated === 'boolean') {
        setIsAnimated(parsed.settings.isAnimated);
      }
      if (typeof parsed.settings?.snapEnabled === 'boolean') {
        setSnapEnabled(parsed.settings.snapEnabled);
      }
      if (typeof parsed.settings?.snapThreshold === 'number' && Number.isFinite(parsed.settings.snapThreshold)) {
        setSnapThreshold(clamp(parsed.settings.snapThreshold, 1, 80));
      }
      if (typeof parsed.settings?.canvasName === 'string' && parsed.settings.canvasName.trim()) {
        setCanvasName(parsed.settings.canvasName.trim());
      }
      if (
        parsed.settings?.themeColor === '#5B9DFF' ||
        parsed.settings?.themeColor === '#34D399' ||
        parsed.settings?.themeColor === '#F59E0B' ||
        parsed.settings?.themeColor === '#F472B6' ||
        parsed.settings?.themeColor === '#A78BFA'
      ) {
        setThemeColor(parsed.settings.themeColor);
      }

      showToast(`已打开画布：${nextItems.length} 个节点，${nextConnections.length} 条连线`, 'info');
    } catch {
      showToast('打开失败：请检查 JSON 文件格式', 'error');
    } finally {
      event.target.value = '';
    }
  }, [showToast, pushHistory, updateItems, updateConnections, closeNodeMenu, resetConnectionDragState, setViewportState, clamp]);

  const closeContextMenu = useCallback(() => {
    setContextMenuState(prev => ({ ...prev, isOpen: false }));
  }, []);
  const {
    createAssetTargetItem,
    openCreateAssetModal,
    closeCreateAssetModal,
    handleCreateAsset,
    handleAddToExistingAsset,
  } = useAssetCreationFlow({
    items,
    selectedIds,
    addMyAsset: libMgr.addMyAsset,
    setMyAssets: libMgr.setMyAssets,
    showToast,
  });

  const { handleUseLibraryAsset } = useLibraryAssetInjection({
    addItem: (type, extras) => addItem(type, extras),
    updateItem,
    showToast,
  });



  const handleCanvasContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const itemElement = target?.closest('.canvas-item') as HTMLElement | null;
    if (!itemElement) return;
    e.preventDefault();
    e.stopPropagation();
    const itemId = itemElement.dataset.itemId || null;
    if (!itemId) return;
    if (!selectedIds.includes(itemId)) {
      setSelectedIds([itemId]);
      setSelectedConnectionId(null);
    }
    closeNodeMenu();
    setContextMenuState({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      itemId,
    });
  }, [selectedIds, setSelectedIds, closeNodeMenu]);

  const contextToolbarActions = useContextToolbarActions({
    selectedItems,
    openCreateAssetModal,
    openFullscreen: setFullscreenItemId,
    alignSelected,
    distributeSelected,
  });
  const {
    handleContextCopy,
    handleContextPaste,
    handleContextDuplicate,
    handleContextDelete,
    handleContextCreateAsset,
    handleContextCopyToClipboard,
  } = useCanvasContextMenuActions({
    contextMenuItemId: contextMenuState.itemId,
    items,
    copiedItem,
    setCopiedItem,
    addItem,
    duplicateSelected,
    deleteSelected,
    openCreateAssetModal,
    closeContextMenu,
    showToast,
  });

  const guideLabelText = useMemo(() => buildGuideLabelText(alignmentGuides), [alignmentGuides]);

  const shouldShowContextToolbar = useMemo(() => {
    if (!contextAnchor || selectedConnectionId !== null || selectedItems.length === 0) {
      return false;
    }
    if (activeGroup) {
      return false;
    }

    return true;
  }, [contextAnchor, selectedConnectionId, selectedItems, activeGroup]);

  useEffect(() => {
    if (fullscreenItemId && !fullscreenItem) {
      setFullscreenItemId(null);
    }
  }, [fullscreenItemId, fullscreenItem]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const queryMode = params.get('motion');
    if (queryMode === 'lite') {
      setMotionMode('lite');
      return;
    }
    if (queryMode === 'reduced') {
      setMotionMode('reduced');
      return;
    }
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMode = () => {
      setMotionMode(media.matches ? 'reduced' : 'full');
    };
    syncMode();
    media.addEventListener('change', syncMode);
    return () => media.removeEventListener('change', syncMode);
  }, []);



  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || target?.isContentEditable;
      if (isTyping) return;
      if (e.key !== 'Enter') return;
      e.preventDefault();
      setForcePanMode(prev => {
        const next = !prev;
        showToast(next ? '拖拽模式已开启：左键拖动画布' : '拖拽模式已关闭', 'info');
        return next;
      });
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showToast]);

  useCanvasKeyboardShortcuts({
    onDelete: deleteSelected,
    onDuplicate: duplicateSelected,
    onUndo: undo,
    onRedo: redo,
    onResetView: resetViewToFitNodes,
    onEscape: () => {
      if (fullscreenItemId) {
        setFullscreenItemId(null);
        return;
      }
      closeContextMenu();
      setSelectedIds([]);
      setSelectedConnectionId(null);
      closeNodeMenu();
      resetConnectionDragState();
    },
    onSave: handleSaveCanvas,
    onOpen: triggerOpenCanvas,
  });

  // 背景网格
  const gridPattern = useMemo(() => {
    const size = 50;
    return (
      <pattern id="grid" width={size} height={size} patternUnits="userSpaceOnUse">
        <circle cx={size / 2} cy={size / 2} r={1} fill="#333" />
      </pattern>
    );
  }, []);

  return (
    <div className={`canvas-container motion-${motionMode}`} style={{ ['--canvas-accent' as string]: themeColor }}>
      <div className="canvas-atmosphere-layer" aria-hidden />
      <div className="canvas-topbar">
        <div className="canvas-name-wrap">
          {isEditingCanvasName ? (
            <input
              className="canvas-name-input"
              autoFocus
              value={canvasName}
              onChange={(e) => setCanvasName(e.target.value)}
              onBlur={() => setIsEditingCanvasName(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setIsEditingCanvasName(false);
                }
              }}
            />
          ) : (
            <button
              className="canvas-name-btn"
              title="Double-click to edit canvas name"
              onDoubleClick={() => setIsEditingCanvasName(true)}
            >
              {canvasName || 'Untitled Canvas'}
            </button>
          )}
        </div>

      </div>
      <Toolbar
        onAddImageGen={() => addItem('image-gen')}
        onAddVideoGen={() => addItem('video-gen')}

        onAddTextGen={() => addItem('text-gen')}
        onAddTextEditor={() => addItem('text-editor')}
        onAddStoryboard={() => addItem('storyboard')}
        onAddCharacter={() => openLibrary('characters')}
        onAddScene={() => openLibrary('scenes')}
        onAddAudioDisplay={() => addItem('audio-display')}
        onUploadMedia={triggerUploadMedia}
        onAddTable={() => addItem('table')}
        onZoomIn={() => setScale(viewport.scale * 1.2)}
        onZoomOut={() => setScale(viewport.scale / 1.2)}
        onResetView={resetViewToFitNodes}
        onUndo={undo}
        onRedo={redo}
        canUndo={historyStats.past > 0}
        canRedo={historyStats.future > 0}

        lineStyle={currentLineStyle}
        onLineStyleChange={setCurrentLineStyle}
        onToggleAnimation={handleToggleAnimation}
        isAnimated={isAnimated}
        snapEnabled={snapEnabled}
        snapThreshold={snapThreshold}
        onToggleSnap={() => {
          pushHistory();
          setSnapEnabled(prev => !prev);
          clearAlignmentGuides();
        }}
        onSnapThresholdChange={(threshold) => {
          pushHistory();
          setSnapThreshold(threshold);
        }}
        onOpenApiSettings={openApiSettings}
        onSaveCanvas={handleSaveCanvas}
        onOpenCanvas={triggerOpenCanvas}
        onOpenAssetsLibrary={() => {
          closeNodeMenu();
          closeContextMenu();
          openLibrary('media');
        }}
        onOpenHistory={() => {
          closeNodeMenu();
          closeContextMenu();
          openHistoryPanel();
        }}
        onOpenWorkflowLibrary={() => {
          closeNodeMenu();
          closeContextMenu();
          workflowLib.openPanel();
        }}

        onOpenMenu={() => showToast('Menu functionality not implemented yet', 'info')}
        panelOpen={isAddNodesPanelOpen}
        onPanelOpenChange={(open) => {
          setIsAddNodesPanelOpen(open);
          if (open) {
            // If opening from toolbar, reset position to default
            setAddNodesPanelPosition(null);
          }
        }}
        panelPosition={addNodesPanelPosition}
      />

      <div
        ref={containerRef}
        className={`infinite-canvas ${isPanning ? 'panning' : ''}`}
        onWheel={handleWheel}
        onMouseDown={handleCanvasMouseDown}
        onDoubleClick={handleCanvasDoubleClick}
        onMouseMove={handleMouseMove}
        onContextMenu={handleCanvasContextMenu}
        onMouseUp={(e) => finalizeSelection(e.shiftKey)}
        style={{
          cursor: forcePanMode
            ? 'grab'
            : isPanning
              ? 'grab'
              : groupResizing
                ? `${groupResizing.direction}-resize`
                : resizing
                  ? `${resizing.direction}-resize`
                  : draggingId
                    ? 'grabbing'
                    : connectionDrag.isActive
                      ? 'crosshair'
                      : 'default'
        }}
      >
        <svg
          className="canvas-connections"
          width="100%"
          height="100%"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            transform: `translate(${viewport.offsetX}px, ${viewport.offsetY}px) scale(${viewport.scale})`,
            transformOrigin: '0 0',
          }}
        >
          {/* 背景网格 */}
          <defs>{gridPattern}</defs>
          <rect
            width="200%"
            height="200%"
            x={viewport.offsetX % (50 * viewport.scale)}
            y={viewport.offsetY % (50 * viewport.scale)}
            fill="url(#grid)"
          />

          {/* 渲染连线 */}
          <CanvasConnections
            connections={connections}
            items={items}
            selectedConnectionId={selectedConnectionId}
            highlightConnections={highlightConnections}
            onSelectConnection={selectConnection}
            connectionDrag={connectionDrag}
            dragOriginPortType={dragOriginPortType}
            currentLineStyle={currentLineStyle}
          />
        </svg>

        <div
          className="canvas-content"
          style={{
            transform: `translate(${viewport.offsetX}px, ${viewport.offsetY}px) scale(${viewport.scale})`,
            transformOrigin: '0 0',
          }}
        >
          {groupBounds.map(group => {
            const isThisGroupRunning = groupRun.isGroupRunning(group.groupId);
            return (
              <CanvasGroup
                key={group.groupId}
                group={group}
                isActive={activeGroup?.groupId === group.groupId}
                isRunning={isThisGroupRunning}
                progress={groupRun.progress || undefined}
                onMouseDown={handleGroupMouseDown}
                onResizeStart={handleGroupResizeStart}
              />
            );
          })}

          {items.map(item => (
            <CanvasItemComponent
              key={item.id}
              item={item}
              isSelected={selectedIds.includes(item.id)}
              selectedCount={selectedIds.length}
              hidePorts={(item.type === 'image-display' || item.type === 'image-editor') && !!item.imageOutpainting}
              connectionDragActive={connectionDrag.isActive}
              onMouseDown={(e) => handleItemMouseDown(e, item)}
              onResizeStart={handleResizeStart}
              onUpdateItem={updateItem}
              onPortMouseDown={handlePortMouseDown}
              onOpenApiSettings={openApiSettings}
              onGenerationError={(message) => showToast(message, 'error')}
              onSplitToDisplay={splitToDisplayNode}
              onEmitProcessedImageResult={emitProcessedImageResult}
              highlightedPort={snapTarget?.nodeId === item.id ? snapTarget.port : undefined}
              inputImages={
                (item.type === 'video-gen' && 'inputImages' in item)
                  ? item.inputImages
                  : undefined
              }
              onNodeCompleted={handleNodeCompleted}
              onCreateShotVideoNode={createShotVideoNode}
              onBatchCreateShotVideoNodes={batchCreateShotVideoNodes}
            />
          ))}

          {/* 中心标记 */}
          <div className="origin-marker">
            <div className="origin-line origin-line-x" />
            <div className="origin-line origin-line-y" />
          </div>

          {/* 连线拖拽时的提示点 */}
          {connectionDrag.isActive && (
            <div
              className="connection-drop-indicator"
              style={{
                left: connectionDrag.currentPoint.x,
                top: connectionDrag.currentPoint.y,
              }}
            />
          )}

          {selectionBox.isActive && (
            <div
              className="selection-box"
              style={{
                left: Math.min(selectionBox.start.x, selectionBox.current.x),
                top: Math.min(selectionBox.start.y, selectionBox.current.y),
                width: Math.abs(selectionBox.current.x - selectionBox.start.x),
                height: Math.abs(selectionBox.current.y - selectionBox.start.y),
              }}
            />
          )}

          {alignmentGuides.vertical !== null && (
            <>
              <div
                className="alignment-guide alignment-guide-vertical"
                style={{ left: alignmentGuides.vertical }}
              />
              {alignmentGuides.verticalLabel && (
                <div
                  className="alignment-guide-label alignment-guide-label-vertical alignment-guide-label-primary"
                  style={{
                    left: clamp(
                      alignmentGuides.vertical,
                      visibleCanvasBounds.minX + 46,
                      visibleCanvasBounds.maxX - 46
                    ),
                    top: visibleCanvasBounds.minY + 16,
                  }}
                >
                  {guideLabelText.vertical}
                </div>
              )}
            </>
          )}
          {alignmentGuides.horizontal !== null && (
            <>
              <div
                className="alignment-guide alignment-guide-horizontal"
                style={{ top: alignmentGuides.horizontal }}
              />
              {alignmentGuides.horizontalLabel && (
                <div
                  className="alignment-guide-label alignment-guide-label-horizontal alignment-guide-label-secondary"
                  style={{
                    top: clamp(
                      alignmentGuides.horizontal,
                      visibleCanvasBounds.minY + 24,
                      visibleCanvasBounds.maxY - 24
                    ),
                    left: visibleCanvasBounds.minX + 18,
                  }}
                >
                  {guideLabelText.horizontal}
                </div>
              )}
            </>
          )}

          {shouldShowContextToolbar && contextAnchor && (
            <ContextToolbar
              x={contextAnchor.x}
              y={contextAnchor.y}
              placement={contextToolbarPlacement}
              selectedItems={selectedItems}
              onDuplicate={duplicateSelected}
              onDelete={deleteSelected}
              onBringToFront={bringSelectedToFront}
              onFitSelection={fitToSelection}
              onCreateAsset={contextToolbarActions.onCreateAsset}
              onFullscreen={contextToolbarActions.onFullscreen}
              canGroup={canGroup}
              canUngroup={canUngroup}
              onGroup={groupSelected}
              onUngroup={ungroupSelected}
              onAlignLeft={contextToolbarActions.onAlignLeft}
              onAlignCenter={contextToolbarActions.onAlignCenter}
              onAlignRight={contextToolbarActions.onAlignRight}
              onAlignTop={contextToolbarActions.onAlignTop}
              onAlignMiddle={contextToolbarActions.onAlignMiddle}
              onAlignBottom={contextToolbarActions.onAlignBottom}
              onDistributeHorizontal={contextToolbarActions.onDistributeHorizontal}
              onDistributeVertical={contextToolbarActions.onDistributeVertical}
              onClearVideoInput={clearSelectedVideoInput}
              onEdit={handleEditSelection}
            />
          )}

          {activeGroup && (
            <GroupToolbar
              x={activeGroup.x + activeGroup.width / 2}
              y={activeGroup.y}
              onFitSelection={fitToSelection}
              onLayoutGrid={layoutSelectedGrid}
              onLayoutHorizontal={layoutSelectedHorizontal}
              onLayoutVertical={layoutSelectedVertical}
              isRunning={groupRun.isGroupRunning(activeGroup.groupId)}
              runProgress={groupRun.progress ? { completed: groupRun.progress.completed, total: groupRun.progress.total, label: groupRun.progress.label } : undefined}
              onRunGroup={() => activeGroup && groupRun.startRun(activeGroup.groupId)}
              onStopGroup={groupRun.stopRun}
              workflowId={(() => { const wid = items.find(i => activeGroup.itemIds.includes(i.id) && i.workflowId)?.workflowId; return wid && workflowLib.myWorkflows.some(w => w.id === wid) ? wid : undefined; })()}
              onCreateWorkflow={handleCreateWorkflow}
              onUpdateWorkflow={handleUpdateWorkflow}
              onUngroup={ungroupSelected}
              onColorChange={(color) => {
                if (!activeGroup) return;
                pushHistory();
                const newItems = items.map(i => {
                  if (activeGroup.itemIds.includes(i.id)) {
                    return { ...i, groupColor: color === 'transparent' ? undefined : color };
                  }
                  return i;
                });
                updateItems(newItems);
              }}
              initialColor={activeGroup.color}
            />
          )}
        </div>
      </div>

      {minimapVisible ? (
        <MiniMap
          items={items}
          viewport={viewport}
          containerWidth={containerSize.width}
          containerHeight={containerSize.height}
          onViewportCenterChange={handleMiniMapCenterChange}
          onZoomIn={() => setScale(viewport.scale * 1.2)}
          onZoomOut={() => setScale(viewport.scale / 1.2)}
          onResetView={resetViewToFitNodes}
          onScaleChange={(scale) => setScale(scale)}

          width={170}
          height={110}
        />
      ) : (
        <button
          className="minimap-open-toggle"
          onClick={() => setMinimapVisible(true)}
          title="Open minimap"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="3" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
            <path d="M2 7.5H16M6.5 3V15" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </button>
      )}

      <div className="canvas-info">
        缩放: {Math.round(viewport.scale * 100)}% |
        位移: ({Math.round(viewport.offsetX)}, {Math.round(viewport.offsetY)}) |
        节点: {items.length} | 连线: {connections.length} | 选中: {selectedIds.length} |
        吸附: {snapEnabled ? `开(${snapThreshold}px)` : '关'} |
        历史: {historyStats.past}/{historyStats.future}
      </div>

      {/* 操作提示 */}
      {items.length > 0 && !nodeMenu.isOpen && (
        <div className="canvas-hint">
          端口拖拽连线，双击空白新建节点，Enter 切换拖拽模式，Ctrl/Cmd + 滚轮快速缩放
        </div>
      )}

      {/* 节点创建菜单 */}
      {nodeMenu.isOpen && (
        <NodeMenu
          x={nodeMenu.x}
          y={nodeMenu.y}
          allowedTypes={allowedNodeTypes}
          portHints={portHints}
          onSelect={handleCreateNodeFromMenu}
          onClose={closeNodeMenu}
        />
      )}

      {fullscreenItem && (
        <NodeFullscreenOverlay
          item={fullscreenItem}
          onClose={() => setFullscreenItemId(null)}
          onUpdateItem={updateItem}
          onSplitToDisplay={splitToDisplayNode}
          onOpenApiSettings={openApiSettings}
        />
      )}

      {/* API 设置模态框 */}
      <ApiSettingsModal
        isOpen={showApiSettings}
        onClose={closeApiSettings}
        onSave={(apiKey) => {
          initSeedream({ apiKey, useProxy: true });
          // 触发重新渲染以更新 API Key 状态
          setItems([...items]);
        }}
      />

      <HistoryPanel
        isOpen={historyPanelOpen}
        onClose={closeHistoryPanel}
        onUseAsset={handleUseLibraryAsset}
        onSaveHistoryAsAsset={(historyItem) => {
          console.log('Save history as asset:', historyItem);
        }}
      />

      <LibraryPanel
        isOpen={libraryOpen}
        onClose={closeLibrary}
        initialMode={libraryInitialMode}
        publicAssets={PUBLIC_ASSETS}
        myAssets={libMgr.myAssets}
        onUseAsset={handleUseLibraryAsset}
        onDeleteMyAsset={libMgr.handleDeleteMyAsset}
        publicCharacters={libMgr.charLib.publicCharacters}
        myCharacters={libMgr.charLib.myCharacters}
        onUseCharacter={injectCharacter}
        onDeleteMyCharacter={(id) => libMgr.charLib.deleteCharacter(id)}
        onCreateCharacter={libraryEditorBindings.openCharacterCreate}
        onEditCharacter={libraryEditorBindings.openCharacterEdit}
        publicScenes={libMgr.sceneLib.publicScenes}
        myScenes={libMgr.sceneLib.myScenes}
        onUseScene={injectScene}
        onDeleteMyScene={(id) => libMgr.sceneLib.deleteScene(id)}
        onCreateScene={libraryEditorBindings.openSceneCreate}
        onEditScene={libraryEditorBindings.openSceneEdit}
        onUploadAsset={libraryEditorBindings.triggerAssetUpload}
      />

      <CharacterCreateModal
        isOpen={characterCreateModalOpen}
        onClose={libraryEditorBindings.closeCharacterEditor}
        initialCharacter={libMgr.characterToEdit}
        onSave={(char) => {
          libMgr.handleSaveCharacter(char);
        }}
      />

      <SceneCreateModal
        isOpen={sceneCreateModalOpen}
        onClose={libraryEditorBindings.closeSceneEditor}
        initialScene={libMgr.sceneToEdit}
        onSave={(scene) => {
          libMgr.handleSaveScene(scene);
        }}
      />

      <WorkflowPanel
        isOpen={workflowLib.isOpen}
        publicWorkflows={workflowLib.publicWorkflows}
        myWorkflows={workflowLib.myWorkflows}
        onClose={workflowLib.closePanel}
        onApplyWorkflow={handleApplyWorkflow}
        onDeleteMyWorkflow={workflowLib.deleteWorkflow}
      />

      <ChatPanel
        isOpen={showChatPanel}
        onClose={closeChatPanel}
        onCreateNode={handleCreateNodeFromChat}
        viewportCenter={{
          x: -viewport.offsetX / viewport.scale + (containerSize.width / 2) / viewport.scale,
          y: -viewport.offsetY / viewport.scale + (containerSize.height / 2) / viewport.scale
        }}
      />

      <WorkflowCreateModal
        isOpen={wfModalOpen}
        mode={wfModalMode}
        defaultName={wfModalDefaults.name}
        defaultDescription={wfModalDefaults.description}
        defaultCoverUrl={wfModalDefaults.coverUrl}
        nodeTemplates={wfModalTemplates.nodes}
        connectionTemplates={wfModalTemplates.connections}
        onClose={() => setWfModalOpen(false)}
        onCreate={handleWorkflowModalSubmit}
      />

      <AssetCreateModal
        isOpen={!!createAssetTargetItem}
        defaultName={createAssetTargetItem ? (getItemPrompt(createAssetTargetItem) || getItemContent(createAssetTargetItem) || createAssetTargetItem.type) : 'My Asset'}
        defaultCoverUrl={createAssetTargetItem ? inferCoverFromItem(createAssetTargetItem) : ''}
        defaultCategory={createAssetTargetItem ? inferCategoryFromItem(createAssetTargetItem) : 'image'}
        existingAssets={libMgr.myAssets}
        onClose={closeCreateAssetModal}
        onCreate={handleCreateAsset}
        onAddToExisting={handleAddToExistingAsset}
      />

      <NodeContextMenu
        isOpen={contextMenuState.isOpen}
        x={contextMenuState.x}
        y={contextMenuState.y}
        canPaste={!!copiedItem}
        onClose={closeContextMenu}
        onCreateAsset={handleContextCreateAsset}
        onCopy={handleContextCopy}
        onPaste={handleContextPaste}
        onDuplicate={handleContextDuplicate}
        onDelete={handleContextDelete}
        onCopyToClipboard={handleContextCopyToClipboard}
      />

      <FloatingChatButton onClick={() => showChatPanel ? closeChatPanel() : openChatPanel()} />

      <input
        ref={openCanvasInputRef}
        type="file"
        accept="application/json,.json"
        style={{ display: 'none' }}
        onChange={handleOpenCanvasFile}
      />
      <input
        ref={mediaUploadInputRef}
        type="file"
        accept="image/*,video/*,audio/*"
        style={{ display: 'none' }}
        onChange={handleUploadMediaFile}
      />

      {toast && (
        <div className={`canvas-toast canvas-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
};
