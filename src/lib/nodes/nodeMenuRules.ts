import { CanvasItem, NodeType } from '@/types';
import { validateConnection } from '@/lib/canvas/connectionRules';

export const NODE_MENU_CANDIDATES: NodeType[] = [
  'text-gen',
  'image-gen',
  'video-gen',
  'image-display',
  'video-display',
  'audio-display',
  'image-editor',
  'video-editor',
  'text',
  'table',
  'storyboard',
  'text-editor',
];

const IMAGE_TYPES = new Set<NodeType>(['image', 'image-gen', 'image-display', 'image-editor', 'character', 'scene']);
const VIDEO_TYPES = new Set<NodeType>(['video', 'video-gen', 'video-display', 'video-editor']);
const IMAGE_OUTPUT_PRIORITY: NodeType[] = [
  'image-display',
  'image-editor',
  'image-gen',
  'text-gen',
  'video-gen',
  'text',
  'table',
  'storyboard',
  'video-display',
  'video-editor',
  'audio-display',
];
const VIDEO_OUTPUT_PRIORITY: NodeType[] = [
  'video-display',
  'video-editor',
  'text-gen',
  'text',
  'table',
  'storyboard',
  'image-display',
  'image-editor',
  'image-gen',
  'video-gen',
  'audio-display',
];
const TEXT_OUTPUT_PRIORITY: NodeType[] = [
  'text-gen',
  'text',
  'table',
  'storyboard',
  'image-gen',
  'video-gen',
  'image-display',
  'video-display',
  'audio-display',
  'image-editor',
  'video-editor',
];
const IMAGE_INPUT_PRIORITY: NodeType[] = [
  'image-display',
  'image-editor',
  'image-gen',
  'text-gen',
  'image',
  'text',
  'table',
  'storyboard',
  'video-display',
  'video-editor',
  'video-gen',
  'audio-display',
];
const VIDEO_INPUT_PRIORITY: NodeType[] = [
  'video-display',
  'video-editor',
  'text-gen',
  'video-gen',
  'video',
  'text',
  'table',
  'storyboard',
  'image-display',
  'image-editor',
  'image-gen',
  'audio-display',
];
const DEFAULT_PRIORITY: NodeType[] = [...NODE_MENU_CANDIDATES];
const isImageReceiver = (type: NodeType) => type === 'image-gen' || type === 'image-display' || type === 'image-editor';
const isVideoReceiver = (type: NodeType) => type === 'video-display' || type === 'video-editor';
const isTextReceiver = (type: NodeType) => type === 'text' || type === 'text-gen' || type === 'storyboard';

const getPriorityOrder = (
  anchorNode: CanvasItem | undefined,
  originPortType: 'source' | 'target',
  anchorPort: string
): NodeType[] => {
  if (!anchorNode) return DEFAULT_PRIORITY;

  if (originPortType === 'source') {
    if (IMAGE_TYPES.has(anchorNode.type)) return IMAGE_OUTPUT_PRIORITY;
    if (VIDEO_TYPES.has(anchorNode.type)) return VIDEO_OUTPUT_PRIORITY;
    return TEXT_OUTPUT_PRIORITY;
  }

  if (anchorNode.type === 'video-gen') {
    if (anchorPort === 'last_frame') return IMAGE_INPUT_PRIORITY;
    if (anchorPort === 'reference_image') return IMAGE_INPUT_PRIORITY;
    return IMAGE_INPUT_PRIORITY;
  }

  if (isImageReceiver(anchorNode.type)) return IMAGE_INPUT_PRIORITY;
  if (isVideoReceiver(anchorNode.type)) return VIDEO_INPUT_PRIORITY;
  if (isTextReceiver(anchorNode.type)) return TEXT_OUTPUT_PRIORITY;
  return DEFAULT_PRIORITY;
};

const sortByPriority = (types: NodeType[], priority: NodeType[]) => {
  const priorityMap = new Map(priority.map((type, index) => [type, index]));
  return [...types].sort((a, b) => {
    const pa = priorityMap.get(a) ?? Number.MAX_SAFE_INTEGER;
    const pb = priorityMap.get(b) ?? Number.MAX_SAFE_INTEGER;
    return pa - pb;
  });
};

export const getNodeMenuAllowedTypes = (
  anchorNode: CanvasItem | undefined,
  originPortType: 'source' | 'target',
  anchorPort: string,
  getNodeSize: (type: NodeType) => { width: number; height: number }
): NodeType[] => {
  if (!anchorNode) return [...NODE_MENU_CANDIDATES];

  if (originPortType === 'source') {
    const allowed = NODE_MENU_CANDIDATES.filter((type) => {
      const { width, height } = getNodeSize(type);
      const targetPort = type === 'video-gen' ? 'first_frame' : 'input';
      const virtualTarget = {
        id: '__virtual_target__',
        type,
        x: 0,
        y: 0,
        width,
        height,
      } as CanvasItem;
      return validateConnection(anchorNode, virtualTarget, targetPort).valid;
    });
    return sortByPriority(allowed, getPriorityOrder(anchorNode, originPortType, anchorPort));
  }

  const allowed = NODE_MENU_CANDIDATES.filter((type) => {
    const { width, height } = getNodeSize(type);
    const virtualSource = {
      id: '__virtual_source__',
      type,
      x: 0,
      y: 0,
      width,
      height,
    } as CanvasItem;
    return validateConnection(virtualSource, anchorNode, anchorPort || 'input').valid;
  });
  return sortByPriority(allowed, getPriorityOrder(anchorNode, originPortType, anchorPort));
};

export const getNodeMenuPortHints = (
  allowedTypes: NodeType[],
  originPortType: 'source' | 'target',
  anchorPort: string,
  anchorNode?: CanvasItem
): Partial<Record<NodeType, string>> => {
  const hints: Partial<Record<NodeType, string>> = {};
  allowedTypes.forEach((type) => {
    if (originPortType === 'target' && anchorNode) {
      if (anchorNode.type === 'video-gen') {
        if (anchorPort === 'last_frame') {
          hints[type] = '作为尾帧输入';
          return;
        }
        if (anchorPort === 'reference_image') {
          hints[type] = '作为参考图输入';
          return;
        }
        hints[type] = '作为首帧输入';
        return;
      }
      if (anchorNode.type === 'image-gen') {
        hints[type] = '作为参考图输入';
        return;
      }
      if (anchorNode.type === 'image-display' || anchorNode.type === 'image-editor') {
        hints[type] = '为图像节点提供内容';
        return;
      }
      if (anchorNode.type === 'video-display' || anchorNode.type === 'video-editor') {
        hints[type] = '为视频节点提供内容';
        return;
      }
      hints[type] = `作为来源连接到 ${anchorPort || 'input'} 端口`;
      return;
    }

    if (originPortType === 'source') {
      if (type === 'video-gen') {
        hints[type] = '连接到首帧端口';
      } else if (type === 'image-gen') {
        hints[type] = '连接到参考输入';
      } else if (type === 'text-gen') {
        hints[type] = '连接到文本输入';
      } else if (type === 'image-display' || type === 'image-editor') {
        hints[type] = '接收图像内容';
      } else if (type === 'video-display' || type === 'video-editor') {
        hints[type] = '接收视频内容';
      } else {
        hints[type] = '连接到输入端口';
      }
    }
  });
  return hints;
};
