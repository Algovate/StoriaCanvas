import { getApiKey } from './seedream';

export interface SeedanceConfig {
  apiKey: string;
  endpoint?: string;
  useProxy?: boolean;
  model?: string;
}

export interface SeedanceGenerateRequest {
  prompt: string;
  imageUrls?: string[];
  firstFrameUrl?: string;
  lastFrameUrl?: string;
  referenceImageUrls?: string[];
  duration?: number;
  resolution?: '480p' | '720p' | '1080p';
  ratio?: '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '21:9' | 'adaptive';
  generateAudio?: boolean;
  watermark?: boolean;
}

export interface SeedanceGenerateResult {
  taskId: string;
  status: string;
  videoUrl?: string;
  lastFrameUrl?: string;
}

export class SeedanceService {
  private config: SeedanceConfig;

  constructor(config: SeedanceConfig) {
    this.config = {
      endpoint: config.useProxy ? '/api/volcengine' : 'https://ark.cn-beijing.volces.com',
      apiKey: config.apiKey,
      model: config.model || 'doubao-seedance-1-5-pro-251215',
    };
  }

  private getEndpoint(): string {
    return this.config.endpoint || 'https://ark.cn-beijing.volces.com';
  }

  private async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  private buildContent(request: SeedanceGenerateRequest) {
    const content: Array<Record<string, unknown>> = [
      { type: 'text', text: request.prompt },
    ];

    if (request.firstFrameUrl) {
      content.push({
        type: 'image_url',
        image_url: { url: request.firstFrameUrl },
        role: 'first_frame',
      });
    }

    if (request.lastFrameUrl) {
      content.push({
        type: 'image_url',
        image_url: { url: request.lastFrameUrl },
        role: 'last_frame',
      });
    }

    if (request.referenceImageUrls?.length) {
      request.referenceImageUrls.forEach((url) => {
        content.push({
          type: 'image_url',
          image_url: { url },
          role: 'reference_image',
        });
      });
    }

    if (request.imageUrls?.length) {
      request.imageUrls.forEach((url) => {
        content.push({
          type: 'image_url',
          image_url: { url },
        });
      });
    }

    return content;
  }

  async createTask(request: SeedanceGenerateRequest): Promise<{ id: string }> {
    const endpoint = this.getEndpoint();
    const response = await fetch(`${endpoint}/api/v3/contents/generations/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        content: this.buildContent(request),
        duration: request.duration ?? 5,
        resolution: request.resolution ?? '720p',
        ratio: request.ratio ?? 'adaptive',
        watermark: request.watermark ?? false,
        generate_audio: request.generateAudio ?? false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Seedance create task failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    if (!data?.id) {
      throw new Error('Seedance create task failed: missing task id');
    }

    return data;
  }

  async getTask(taskId: string): Promise<any> {
    const endpoint = this.getEndpoint();
    const response = await fetch(`${endpoint}/api/v3/contents/generations/tasks/${taskId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.apiKey}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Seedance get task failed: ${response.status} - ${errorText}`);
    }

    return response.json();
  }

  async generateVideo(
    request: SeedanceGenerateRequest,
    options: { pollIntervalMs?: number; maxPollCount?: number } = {},
  ): Promise<SeedanceGenerateResult> {
    const pollIntervalMs = options.pollIntervalMs ?? 5000;
    const maxPollCount = options.maxPollCount ?? 120;

    const createData = await this.createTask(request);
    const taskId = createData.id;

    for (let i = 0; i < maxPollCount; i += 1) {
      const task = await this.getTask(taskId);
      const status = task?.status;

      if (status === 'succeeded') {
        const videoUrl =
          task?.content?.video_url ||
          task?.content?.videoUrl ||
          task?.video_url ||
          task?.videoUrl ||
          task?.output?.video_url ||
          task?.output?.videoUrl ||
          task?.content?.videos?.[0]?.url ||
          task?.content?.video_urls?.[0];

        const lastFrameUrl =
          task?.content?.last_frame_url ||
          task?.content?.lastFrameUrl ||
          task?.last_frame_url ||
          task?.lastFrameUrl;

        if (!videoUrl) {
          throw new Error(`Seedance task succeeded but missing video url: ${JSON.stringify(task)}`);
        }

        return {
          taskId,
          status,
          videoUrl,
          lastFrameUrl,
        };
      }

      if (status === 'failed' || status === 'expired') {
        const message = task?.error?.message || task?.error?.code || 'unknown task error';
        throw new Error(`Seedance task ${status}: ${message}`);
      }

      await this.sleep(pollIntervalMs);
    }

    throw new Error(`Seedance task timeout: ${taskId}`);
  }
}

let seedanceInstance: SeedanceService | null = null;

export function initSeedance(config: SeedanceConfig): SeedanceService {
  seedanceInstance = new SeedanceService(config);
  return seedanceInstance;
}

export function getSeedance(): SeedanceService | null {
  return seedanceInstance;
}

export function getOrInitSeedance(model?: string): SeedanceService {
  if (seedanceInstance) return seedanceInstance;
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('API Key 未配置');
  }
  return initSeedance({ apiKey, useProxy: true, model });
}
