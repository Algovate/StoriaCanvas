export type ModelProvider = 'volcengine' | 'surtoa';

export type VideoResolution = '480p' | '720p' | (string & {});
export type VideoAspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9' | '3:2' | '2:3' | 'adaptive' | (string & {});

export interface ImageGenerationRequest {
  prompt: string;
  model: string;
  inputImageUrl?: string;
  batchCount?: 1 | 2 | 3 | 4;
  width?: number;
  height?: number;
}

export interface VideoGenerationRequest {
  prompt: string;
  model: string;
  firstFrameUrl?: string;
  lastFrameUrl?: string;
  referenceImageUrls?: string[];
  duration?: number;
  resolution?: VideoResolution;
  ratio?: VideoAspectRatio;
}

export interface ImageGenerationResult {
  imageUrls: string[];
  raw?: unknown;
}

export interface VideoGenerationResult {
  videoUrl: string;
  lastFrameUrl?: string;
  raw?: unknown;
}

export interface ImageProvider {
  generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult>;
}

export interface VideoProvider {
  generateVideo(request: VideoGenerationRequest): Promise<VideoGenerationResult>;
}
