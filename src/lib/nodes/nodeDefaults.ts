import { CanvasItem, NodeType, Point } from '@/types';

export const getDefaultNodeSize = (type: NodeType): { width: number; height: number } => {
  switch (type) {
    case 'image-gen':
    case 'video-gen':
      return { width: 280, height: 320 };
    case 'text-gen':
      return { width: 320, height: 300 };
    case 'text-editor':
      return { width: 320, height: 400 };
    case 'image-display':
    case 'image-editor':
      return { width: 320, height: 280 };
    case 'video-display':
    case 'video-editor':
      return { width: 320, height: 300 };
    case 'audio-display':
      return { width: 320, height: 160 };
    case 'storyboard':
      return { width: 840, height: 480 };
    case 'video':
      return { width: 320, height: 180 };
    case 'table':
      return { width: 320, height: 200 };
    case 'character':
      return { width: 300, height: 420 }; // Vertical poster ratio, slightly smaller
    case 'scene':
      return { width: 420, height: 280 }; // Landscape aspect ratio for scenes
    default:
      return { width: 200, height: 150 };
  }
};

export const getDefaultNodePorts = (type: NodeType): { source: string[]; target: string[] } => ({
  source: ['output'],
  target:
    type === 'video-gen'
      ? ['first_frame', 'last_frame', 'reference_image']
      : ['input'],
});

export const createCanvasItem = (params: {
  id: string;
  type: NodeType;
  center: Point;
  zIndex: number;
  extras?: Partial<CanvasItem>;
}): CanvasItem => {
  const { id, type, center, zIndex, extras = {} } = params;
  const { width, height } = getDefaultNodeSize(type);
  return {
    id,
    type,
    x: center.x - width / 2,
    y: center.y - height / 2,
    width,
    height,
    status: 'idle',
    progress: 0,
    ports: getDefaultNodePorts(type),
    zIndex,
    ...extras,
  } as CanvasItem;
};
