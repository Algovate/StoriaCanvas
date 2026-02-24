import { CONFIG } from '../config/constants';

// 火山引擎 Seedream API 配置
export interface SeedreamConfig {
  apiKey: string;
  endpoint?: string;
  useProxy?: boolean;
  model?: string;
}

export interface SeedreamRequest {
  prompt: string;
  model?: string;
  negative_prompt?: string;
  image?: string;
  n?: number;
  width?: number;
  height?: number;
  steps?: number;
  cfg_scale?: number;
}

export interface SeedreamResponse {
  id?: string;
  status?: string;
  code?: number;
  message?: string;
  data?: unknown;
  result?: unknown;
  error?: unknown;
}

// Seedream API 类
export class SeedreamService {
  private config: SeedreamConfig;

  constructor(config: SeedreamConfig) {
    this.config = {
      endpoint: config.useProxy ? CONFIG.SEEDREAM.PROXY_ENDPOINT : CONFIG.SEEDREAM.DEFAULT_ENDPOINT,
      apiKey: config.apiKey,
      model: config.model || CONFIG.SEEDREAM.MODELS.DEFAULT,
    };
  }

  // 获取端点 URL
  private getEndpoint(): string {
    return this.config.endpoint || CONFIG.SEEDREAM.DEFAULT_ENDPOINT;
  }

  // 生成图像 - 支持多种格式
  async generateImage(request: SeedreamRequest): Promise<any> {
    try {
      const endpoint = this.getEndpoint();
      const size = this.resolveImageSize(request.width, request.height);

      const body = {
        model: request.model || this.config.model,
        prompt: request.prompt,
        ...(request.image ? { image: request.image } : {}),
        size,
        response_format: 'url',
        watermark: false,
        n: request.n ?? 1,
      };

      console.log('[Seedream] Request payload keys:', Object.keys(body));
      if (body.image) console.log('[Seedream] Image present, length:', body.image.length);

      // Ark image generation endpoint
      const response = await fetch(`${endpoint}/api/v3/images/generations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Seedream API Response:', data);

      return data;
    } catch (error) {
      console.error('Seedream API error:', error);
      throw error;
    }
  }

  // 将当前画布里的常见尺寸映射到 Ark API 可用规格
  private resolveImageSize(width?: number, height?: number): string {
    console.log('[Seedream] resolveImageSize input:', { width, height });
    if (!width || !height) return '2048x2048';
    // 直接返回 WxH 格式，让 API 自行校验或缩放
    return `${width}x${height}`;
  }
}

// 创建实例的工厂函数
let seedreamInstance: SeedreamService | null = null;

export function initSeedream(config: SeedreamConfig): SeedreamService {
  seedreamInstance = new SeedreamService(config);
  return seedreamInstance;
}

export function getSeedream(): SeedreamService | null {
  return seedreamInstance;
}

// 本地存储管理
const API_KEY_STORAGE_KEY = CONFIG.SEEDREAM.STORAGE_KEYS.API_KEY;

export function saveApiKey(apiKey: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, apiKey);
}

export function getApiKey(): string | null {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function clearApiKey(): void {
  localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function hasApiKey(): boolean {
  return !!getApiKey();
}
