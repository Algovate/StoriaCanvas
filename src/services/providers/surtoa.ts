import { SurtoaService, getSurtoaApiKey } from '../surtoa';
import type { 
  VideoProvider, 
  VideoGenerationRequest, 
  VideoGenerationResult 
} from './types';
import { registerVideoProvider } from './registry';

export class SurtoaVideoProvider implements VideoProvider {
  async generateVideo(request: VideoGenerationRequest): Promise<VideoGenerationResult> {
    const apiKey = getSurtoaApiKey();
    const service = new SurtoaService(apiKey || '');
    
    // Start task
    const imageUrls: string[] = [];
    if (request.firstFrameUrl) imageUrls.push(request.firstFrameUrl);
    if (request.referenceImageUrls) imageUrls.push(...request.referenceImageUrls);

    // Start task
    const taskId = await service.startVideoTask({
      prompt: request.prompt,
      imageUrls: imageUrls,
      aspectRatio: request.ratio,
      videoLength: request.duration,
      resolutionName: request.resolution,
      preset: request.model, // Map model to surtoa preset
    });

    return new Promise((resolve, reject) => {
      let resolvedUrl: string | undefined;
      
      const timeout = setTimeout(() => {
        reject(new Error('Surtoa 视频生成超时'));
      }, 300000); // 5 minutes timeout

      service.streamVideoTask(taskId, (event) => {
        if (event.type === 'error') {
          clearTimeout(timeout);
          reject(new Error(event.message || 'Surtoa 生成失败'));
        } else if (event.type === 'resolved') {
          resolvedUrl = event.url;
        } else if (event.type === 'progress') {
          // Progress is handled by we can log it
          console.log(`[Surtoa] Progress: ${event.progress}%`);
        }
      }).then(() => {
        clearTimeout(timeout);
        if (resolvedUrl) {
          resolve({
            videoUrl: resolvedUrl,
            raw: { taskId }
          });
        } else {
          reject(new Error('Surtoa 生成结束但未获得视频 URL'));
        }
      }).catch((err) => {
          clearTimeout(timeout);
          reject(err);
      });
    });
  }
}

// Initial registration is now handled explicitly in registry.ts
