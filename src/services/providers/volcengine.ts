import { extractImageUrlsFromResponse } from '@/components/nodes/nodePresets';
import {
  getApiKey,
  getSeedream,
  initSeedream,
} from '@/services/seedream';
import { getOrInitSeedance } from '@/services/seedance';
import type {
  ImageGenerationRequest,
  ImageGenerationResult,
  ImageProvider,
  VideoGenerationRequest,
  VideoGenerationResult,
  VideoProvider,
} from './types';

function getVolcengineImageService() {
  const existing = getSeedream();
  if (existing) return existing;
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('API Key 未配置或对应服务未初始化');
  }
  return initSeedream({ apiKey, useProxy: true });
}

export class VolcengineImageProvider implements ImageProvider {
  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const service = getVolcengineImageService();
    const raw = await service.generateImage({
      prompt: request.prompt,
      image: request.inputImageUrl,
      model: request.model,
      n: request.batchCount ?? 1,
      width: request.width,
      height: request.height,
    });
    const imageUrls = extractImageUrlsFromResponse(raw);
    if (imageUrls.length === 0) {
      throw new Error('无法解析 API 图像响应');
    }
    return { imageUrls, raw };
  }
}

export class VolcengineVideoProvider implements VideoProvider {
  async generateVideo(request: VideoGenerationRequest): Promise<VideoGenerationResult> {
    const service = getOrInitSeedance(request.model);
    const seedanceRatio = (request.ratio === '3:2' ? '16:9' : 
                          request.ratio === '2:3' ? '9:16' : 
                          request.ratio) as any;

    const raw = await service.generateVideo({
      prompt: request.prompt,
      firstFrameUrl: request.firstFrameUrl,
      lastFrameUrl: request.lastFrameUrl,
      referenceImageUrls: request.referenceImageUrls,
      duration: request.duration ?? 5,
      resolution: (request.resolution || '720p') as any,
      ratio: seedanceRatio ?? '16:9',
    });
    if (!raw.videoUrl) {
      throw new Error('Seedance returned empty video url');
    }
    return {
      videoUrl: raw.videoUrl,
      lastFrameUrl: raw.lastFrameUrl,
      raw,
    };
  }
}
