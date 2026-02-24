import { CONFIG } from '@/config/constants';
import { getApiKey } from '@/services/seedream';
import type {
  ImageGenerationRequest,
  ImageGenerationResult,
  ImageProvider,
  VideoGenerationRequest,
  VideoGenerationResult,
  VideoProvider,
} from './types';

type JsonRecord = Record<string, unknown>;

const SUPPORTED_IMAGE_RATIOS = ['1:1', '9:16', '16:9', '3:4', '4:3'] as const;

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === 'object' && value !== null ? (value as JsonRecord) : undefined;
}

function mapRatioFromSize(width?: number, height?: number): string | undefined {
  if (!width || !height) return undefined;
  const ratio = width / height;
  let best: (typeof SUPPORTED_IMAGE_RATIOS)[number] = SUPPORTED_IMAGE_RATIOS[0];
  let minDelta = Number.POSITIVE_INFINITY;
  SUPPORTED_IMAGE_RATIOS.forEach((candidate) => {
    const [w, h] = candidate.split(':').map(Number);
    const delta = Math.abs(ratio - w / h);
    if (delta < minDelta) {
      minDelta = delta;
      best = candidate;
    }
  });
  return best;
}

function mapResolutionFromSize(width?: number, height?: number): '1k' | '2k' | '4k' | undefined {
  const maxEdge = Math.max(width ?? 0, height ?? 0);
  if (!maxEdge) return undefined;
  if (maxEdge >= 3500) return '4k';
  if (maxEdge >= 1800) return '2k';
  return '1k';
}

async function parseJimengResponse(response: Response): Promise<JsonRecord> {
  const text = await response.text();
  let payload: unknown = {};
  try {
    payload = text ? JSON.parse(text) : {};
  } catch {
    if (!response.ok) {
      throw new Error(`Jimeng API error: ${response.status} - ${text}`);
    }
  }

  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null
      ? String((payload as JsonRecord).message ?? text)
      : text;
    throw new Error(`Jimeng API error: ${response.status} - ${message}`);
  }

  const result = asRecord(payload) ?? {};
  const code = result.code;
  if (typeof code === 'number' && code !== 0) {
    const message = String(result.message ?? 'Jimeng API returned an error');
    throw new Error(`Jimeng API error(${code}): ${message}`);
  }

  return result;
}

function getAuthHeaders() {
  const token = getApiKey();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  const region = CONFIG.JIMENG.DEFAULT_REGION;
  if (region) {
    headers['X-Region'] = region;
  }
  return headers;
}

export class JimengImageProvider implements ImageProvider {
  async generateImage(request: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const ratio = mapRatioFromSize(request.width, request.height);
    const resolution = mapResolutionFromSize(request.width, request.height);
    const payload: Record<string, unknown> = {
      prompt: request.prompt,
      model: request.model,
      response_format: 'url',
      ...(ratio ? { ratio } : {}),
      ...(resolution ? { resolution } : {}),
    };
    const isImageToImage = Boolean(request.inputImageUrl);
    if (isImageToImage && request.inputImageUrl) {
      payload.images = [request.inputImageUrl];
    }

    const response = await fetch(
      `${CONFIG.JIMENG.PROXY_ENDPOINT}${isImageToImage ? '/v1/images/compositions' : '/v1/images/generations'}`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      },
    );
    const data = await parseJimengResponse(response);

    const rows = Array.isArray(data.data) ? data.data : [];
    const imageUrls = rows
      .map((entry) => {
        const obj = asRecord(entry);
        if (!obj) return undefined;
        const url = typeof obj.url === 'string' ? obj.url : undefined;
        if (url) return url;
        const b64 = typeof obj.b64_json === 'string' ? obj.b64_json : undefined;
        return b64 ? `data:image/png;base64,${b64}` : undefined;
      })
      .filter((url): url is string => typeof url === 'string' && url.length > 0);

    if (imageUrls.length === 0) {
      throw new Error('Jimeng 返回结果中未包含可用图片 URL');
    }

    return { imageUrls, raw: data };
  }
}

export class JimengVideoProvider implements VideoProvider {
  async generateVideo(request: VideoGenerationRequest): Promise<VideoGenerationResult> {
    const mediaInputs = [
      ...(request.firstFrameUrl ? [request.firstFrameUrl] : []),
      ...(request.lastFrameUrl ? [request.lastFrameUrl] : []),
      ...(request.referenceImageUrls ?? []),
    ].filter((url, index, all) => Boolean(url) && all.indexOf(url) === index);

    const response = await fetch(`${CONFIG.JIMENG.PROXY_ENDPOINT}/v1/videos/generations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        prompt: request.prompt,
        model: request.model,
        duration: request.duration ?? 5,
        resolution: request.resolution ?? '720p',
        ratio: request.ratio ?? '16:9',
        ...(mediaInputs.length > 0 ? { file_paths: mediaInputs.slice(0, 2) } : {}),
      }),
    });
    const data = await parseJimengResponse(response);
    const rows = Array.isArray(data.data) ? data.data : [];
    const first = asRecord(rows[0]);
    const videoUrl = first && typeof first.url === 'string' ? first.url : undefined;
    if (!videoUrl) {
      throw new Error('Jimeng 返回结果中未包含可用视频 URL');
    }
    return { videoUrl, raw: data };
  }
}
