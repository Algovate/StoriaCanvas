export interface Point {
  x: number;
  y: number;
}

export interface Group {
  groupId: string;
  itemIds: string[];
  x: number;
  y: number;
  width: number;
  height: number;
}

export type NodeType =
  | 'video'           // 视频展示
  | 'image'           // 图像展示
  | 'text'            // 文本
  | 'table'           // 表格
  | 'storyboard'      // 分镜节点
  | 'shape'           // 形状
  | 'image-editor'    // 图像编辑节点
  | 'video-editor'    // 视频编辑节点
  | 'text-gen'        // 文本生成节点 (Text Generation)
  | 'text-editor'     // 文本编辑节点 (Rich Text Editor)
  | 'image-gen'       // 图像生成节点
  | 'video-gen'       // 视频生成节点
  | 'image-display'   // 图像展示节点(带来源)
  | 'video-display'   // 视频展示节点(带来源)
  | 'audio-display'   // 音频展示节点(带来源)
  | 'character'       // 角色节点
  | 'scene';          // 场景节点

export type LineStyle = 'solid' | 'dashed' | 'dotted' | 'bezier' | 'step';

export type PortType = 'source' | 'target';
export type GenerationStatus = 'idle' | 'generating' | 'completed' | 'error';
export type VideoInputRole = 'input' | 'first_frame' | 'last_frame' | 'reference_image';
export type StoryboardViewMode = 'default' | 'creative';
export type StoryboardColumnKey =
  | 'shotNumber'
  | 'firstFrameImage'
  | 'visualDescription'
  | 'contentDescription'
  | 'startSeconds'
  | 'endSeconds'
  | 'durationSeconds'
  | 'shotSize'
  | 'cameraAngle'
  | 'cameraMovement'
  | 'focalDepth'
  | 'lighting'
  | 'music'
  | 'dialogue';

export interface StoryboardShot {
  id: string;
  shotNumber: number;
  firstFrameImage?: string;
  visualDescription: string;
  contentDescription: string;
  startSeconds: number;
  endSeconds?: number;
  durationSeconds: number;
  sceneLabel: string;
  shotSize?: string;
  cameraAngle?: string;
  cameraMovement?: string;
  focalDepth?: string;
  lighting?: string;
  music?: string;
  dialogue?: string;
  /* Video generation integration */
  videoNodeId?: string;
  videoUrl?: string;
  videoStatus?: 'idle' | 'generating' | 'done' | 'error';
}

export interface Connection {
  id: string;
  sourceId: string;      // 源节点ID
  targetId: string;      // 目标节点ID
  sourcePort?: string;   // 源端口名称
  targetPort?: string;   // 目标端口名称
  lineStyle: LineStyle;
  color?: string;
  label?: string;        // 连线标签
  animated?: boolean;    // 是否动画
}

export interface BaseCanvasItem {
  id: string;
  groupId?: string;
  workflowId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex?: number;
  groupColor?: string;
  imageAspectLockAxis?: 'auto' | 'width' | 'height';
  sourceId?: string;
  ports?: {
    source?: string[];
    target?: string[];
  };
}

export interface ImageGenItem extends BaseCanvasItem {
  type: 'image-gen';
  prompt?: string;
  status?: GenerationStatus;
  progress?: number;
  duration?: number;
  url?: string;
  thumbnail?: string;
  // specialized
  inputImageUrl?: string;
  inputImages?: Array<{ id: string; url: string }>;
  imageBatchCount?: 1 | 2 | 3 | 4;
  imageUrls?: string[];
  imageActiveIndex?: number;
  imageCollapsed?: boolean;
  /** Provider identifier – drives service routing in nodeExecutors */
  modelProvider?: 'jimeng' | 'volcengine';
  /** API model string as sent to the provider */
  modelId?: string;
  /** @deprecated Use modelProvider + modelId instead. Kept for backward compatibility with saved canvas data. */
  modelName?: string;
}

export interface VideoGenItem extends BaseCanvasItem {
  type: 'video-gen';
  label?: string;
  prompt?: string;
  status?: GenerationStatus;
  progress?: number;
  duration?: number;
  url?: string;
  thumbnail?: string;
  videoQuality?: '480p' | '720p' | '1080p';
  videoFirstFrameUrl?: string; // input for video gen
  videoLastFrameUrl?: string;
  videoReferenceImageUrls?: string[];
  inputImageUrl?: string; // reference (deprecated)
  inputImages?: Array<{ id: string; url: string }>; // unified image inputs
  inputVideoUrl?: string; // video-to-video
  inputAudioUrl?: string; // audio-reactive
  /** Provider identifier – drives service routing in nodeExecutors */
  modelProvider?: 'jimeng' | 'volcengine';
  /** API model string as sent to the provider */
  modelId?: string;
  /** @deprecated Use modelProvider + modelId instead. Kept for backward compatibility with saved canvas data. */
  modelName?: string;
}

export interface TextGenItem extends BaseCanvasItem {
  type: 'text-gen';
  prompt?: string;
  status?: GenerationStatus;
  content?: string;
  inputImageUrl?: string;
  inputImages?: Array<{ id: string; url: string }>;
  inputVideoUrl?: string;
}

export interface StoryboardItem extends BaseCanvasItem {
  type: 'storyboard';
  prompt?: string;
  storyboardView?: StoryboardViewMode;
  storyboardShots?: StoryboardShot[];
  storyboardColumns?: StoryboardColumnKey[];
}

export interface TableItem extends BaseCanvasItem {
  type: 'table';
  tableData?: string[][];
}

export interface TextItem extends BaseCanvasItem {
  type: 'text';
  content?: string;
}

export interface TextEditorItem extends BaseCanvasItem {
  type: 'text-editor';
  content?: string;
  isExpanded?: boolean;
}

export interface ImageEditorItem extends BaseCanvasItem {
  type: 'image-editor';
  url?: string;
  thumbnail?: string;
  prompt?: string;
  imageUrls?: string[];
  imageActiveIndex?: number;
  imageCollapsed?: boolean;
  // specialized for internal tool
  imageOutpainting?: boolean;
  // Editor params
  imageFit?: 'cover' | 'contain';
  imageScale?: number;
  imageRotation?: number;
  imageFlipX?: boolean;
  imageEnhanced?: boolean;
  imageRedraw?: boolean;
  imageEraseMode?: boolean;
  imageCutout?: boolean;
  imageRelight?: boolean;
  imageAnglePreset?: 0 | 1 | 2;
  imageOutpaintRatio?: 'original' | '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  imageOutpaintOffsetX?: number;
  imageOutpaintOffsetY?: number;
}

export interface VideoEditorItem extends BaseCanvasItem {
  type: 'video-editor';
  url?: string;
  thumbnail?: string;
  prompt?: string;
  duration?: number;
}

export interface CharacterItem extends BaseCanvasItem {
  type: 'character';
  characterId?: string; // Link to library
  name: string;
  description?: string;
  avatarUrl?: string; // cover image
  tags?: string[];
  visualPrompt?: string; // For generating consistency
  role?: string;
}

export interface SceneItem extends BaseCanvasItem {
  type: 'scene';
  sceneId?: string; // Link to library
  name: string;
  description?: string;
  imageUrl?: string; // cover image
  tags?: string[];
  visualPrompt?: string;
}

// Display nodes usually sourced from a generation node
export interface DisplayItem extends BaseCanvasItem {
  type: 'image-display' | 'video-display' | 'audio-display' | 'image' | 'video' | 'shape';
  sourceId?: string;
  url?: string;
  thumbnail?: string;
  prompt?: string;
  content?: string; // for shape text or generic definition
  duration?: number;

  // Image Display/Editor props
  imageUrls?: string[];
  imageActiveIndex?: number;
  imageCollapsed?: boolean;
  imageFit?: 'cover' | 'contain';
  imageScale?: number;
  imageRotation?: number;
  imageFlipX?: boolean;
  imageEnhanced?: boolean;
  imageRedraw?: boolean;
  imageEraseMode?: boolean;
  imageOutpainting?: boolean;
  imageCutout?: boolean;
  imageRelight?: boolean;
  imageAnglePreset?: 0 | 1 | 2;
  imageOutpaintRatio?: 'original' | '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  imageOutpaintOffsetX?: number;
  imageOutpaintOffsetY?: number;
}

// Fallback for types not strictly defined yet or to ease migration
export interface GenericItem extends BaseCanvasItem {
  type: Exclude<NodeType, 'image-gen' | 'video-gen' | 'text-gen' | 'text-editor' | 'storyboard' | 'table' | 'text' | 'image-editor' | 'video-editor' | 'image-display' | 'video-display' | 'audio-display' | 'image' | 'video' | 'shape' | 'character' | 'scene'>;
  [key: string]: any;
}

export type CanvasItem =
  | ImageGenItem
  | VideoGenItem
  | TextGenItem
  | StoryboardItem
  | TableItem
  | TextItem
  | TextEditorItem
  | ImageEditorItem
  | VideoEditorItem
  | CharacterItem
  | SceneItem
  | DisplayItem
  | GenericItem;

export interface ViewportState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

// 连线创建状态
export interface ConnectionDragState {
  isActive: boolean;
  sourceNodeId: string;
  sourcePort: string;
  currentPoint: Point;
}
