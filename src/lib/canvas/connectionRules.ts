import { CanvasItem } from '@/types';

export interface ConnectionValidationResult {
  valid: boolean;
  reason?: string;
}

const IMAGE_SOURCES = new Set<CanvasItem['type']>(['image', 'image-gen', 'image-display', 'image-editor']);
const VIDEO_SOURCES = new Set<CanvasItem['type']>(['video', 'video-gen', 'video-display', 'video-editor']);
const AUDIO_SOURCES = new Set<CanvasItem['type']>(['audio-display']);
const TEXT_SOURCES = new Set<CanvasItem['type']>(['text', 'text-gen', 'storyboard']);
const CHARACTER_SCENE_SOURCES = new Set<CanvasItem['type']>(['character', 'scene']);
const VIDEO_GEN_ALLOWED_PORTS = new Set<string>(['input', 'first_frame', 'last_frame', 'reference_image']);

const acceptsImageInput = (type: CanvasItem['type']) => type === 'image-display' || type === 'image-editor';
const acceptsVideoInput = (type: CanvasItem['type']) => type === 'video-display' || type === 'video-editor';
const isImageGenSource = (type: CanvasItem['type']) =>
  IMAGE_SOURCES.has(type) || CHARACTER_SCENE_SOURCES.has(type) || TEXT_SOURCES.has(type);
const isVideoGenSource = (type: CanvasItem['type']) =>
  IMAGE_SOURCES.has(type) ||
  CHARACTER_SCENE_SOURCES.has(type) ||
  VIDEO_SOURCES.has(type) ||
  AUDIO_SOURCES.has(type) ||
  TEXT_SOURCES.has(type);
const isTextGenSource = (type: CanvasItem['type']) =>
  TEXT_SOURCES.has(type) ||
  IMAGE_SOURCES.has(type) ||
  VIDEO_SOURCES.has(type) ||
  AUDIO_SOURCES.has(type) ||
  type === 'table';

export const validateConnection = (
  sourceNode: CanvasItem | undefined,
  targetNode: CanvasItem | undefined,
  targetPort?: string
): ConnectionValidationResult => {
  if (!sourceNode || !targetNode) {
    return { valid: false, reason: '节点不存在，无法建立连线' };
  }

  if (sourceNode.id === targetNode.id) {
    return { valid: false, reason: '不允许节点连接到自身' };
  }

  switch (targetNode.type) {
    case 'video-gen': {
      if (!isVideoGenSource(sourceNode.type)) {
        return { valid: false, reason: '视频生成节点接受图像、角色、场景、视频、音频或文本输入' };
      }

      if (targetPort && !VIDEO_GEN_ALLOWED_PORTS.has(targetPort)) {
        return { valid: false, reason: '不支持的视频输入端口' };
      }
      return { valid: true };
    }
    case 'image-gen': {
      if (!isImageGenSource(sourceNode.type)) {
        return { valid: false, reason: '图像生成节点接受图像、角色、场景或文本输入' };
      }
      return { valid: true };
    }
    case 'text-gen': {
      if (!isTextGenSource(sourceNode.type)) {
        return { valid: false, reason: '文本生成节点只接受文本、图像、视频、音频或表格来源' };
      }
      return { valid: true };
    }
    case 'audio-display': {
      if (!AUDIO_SOURCES.has(sourceNode.type)) {
        return { valid: false, reason: '音频节点只接受音频输出' };
      }
      return { valid: true };
    }
    default: {
      if (acceptsImageInput(targetNode.type)) {
        if (!IMAGE_SOURCES.has(sourceNode.type)) {
          return { valid: false, reason: '图像节点只接受图像输出' };
        }
        return { valid: true };
      }
      if (acceptsVideoInput(targetNode.type)) {
        if (!VIDEO_SOURCES.has(sourceNode.type)) {
          return { valid: false, reason: '视频展示节点只接受视频输出' };
        }
        return { valid: true };
      }
      return { valid: true };
    }
  }

};
