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

function getJimengEndpointCandidates(pathname: string): string[] {
  const primaryBase = CONFIG.JIMENG.PROXY_ENDPOINT;
  const candidates = [`${primaryBase}${pathname}`];
  // In browser dev flow, Next proxy can fail on long-running upstream requests.
  // Add one direct local fallback to bypass proxy timeout/reset.
  if (typeof window !== 'undefined' && primaryBase === '/api/jimeng') {
    candidates.push(`http://127.0.0.1:5100${pathname}`);
  }
  return candidates;
}

function shouldRetryWithDirectEndpoint(error: unknown, endpoint: string): boolean {
  if (!endpoint.startsWith('/api/jimeng')) return false;
  const message = error instanceof Error ? error.message : String(error);
  const lowerMessage = message.toLowerCase();
  return (
    lowerMessage.includes('internal server error') ||
    lowerMessage.includes('socket hang up') ||
    lowerMessage.includes('econnreset') ||
    lowerMessage.includes('failed to proxy') ||
    lowerMessage.includes('服务连接中断')
  );
}

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === 'object' && value !== null ? (value as JsonRecord) : undefined;
}

function formatJimengBusinessError(code: number, rawMessage: string): string {
  const normalized = rawMessage.trim();
  const innerCodeMatch = normalized.match(/错误码[:：]\s*(\d+)/i);
  const innerCode = innerCodeMatch ? Number(innerCodeMatch[1]) : undefined;
  const lowerMessage = normalized.toLowerCase();
  const isSharkNotPass = lowerMessage.includes('shark not pass');
  const isSafetyRejected = innerCode === 1019 && !isSharkNotPass;

  if (isSafetyRejected) {
    return [
      `Jimeng API error(${code}): 内容未通过安全审核（1019）`,
      '请尝试去掉敏感词、弱化暴力/政治/成人等描述，或改写为更中性、抽象的表达后重试。',
      `原始信息: ${normalized}`,
    ].join('。');
  }

  if (innerCode === 1019 && isSharkNotPass) {
    return [
      `Jimeng API error(${code}): 请求被风控/能力校验拦截（1019）`,
      '这通常与账号或模型可用性有关，不一定是提示词问题。',
      `原始信息: ${normalized}`,
    ].join('。');
  }

  return `Jimeng API error(${code}): ${normalized}`;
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
  const normalizedText = text.trim();
  const lowerText = normalizedText.toLowerCase();
  const isProxyConnectionReset =
    lowerText.includes('econnreset') ||
    lowerText.includes('socket hang up') ||
    lowerText.includes('upstream') ||
    lowerText.includes('failed to proxy');
  let payload: unknown = {};
  try {
    payload = normalizedText ? JSON.parse(normalizedText) : {};
  } catch {
    if (!response.ok) {
      if (isProxyConnectionReset || response.status >= 500) {
        throw new Error('Jimeng 服务连接中断（ECONNRESET/socket hang up）。请确认 jimeng-api 正在运行且 5100 端口可访问。');
      }
      throw new Error(`Jimeng API error: ${response.status} - ${normalizedText || 'empty response body'}`);
    }
  }

  if (!response.ok) {
    if (isProxyConnectionReset || response.status >= 500) {
      throw new Error('Jimeng 服务连接中断（ECONNRESET/socket hang up）。请确认 jimeng-api 正在运行且 5100 端口可访问。');
    }
    const message = typeof payload === 'object' && payload !== null
      ? String((payload as JsonRecord).message ?? normalizedText)
      : normalizedText;
    throw new Error(`Jimeng API error: ${response.status} - ${message}`);
  }

  const result = asRecord(payload) ?? {};
  const code = result.code;
  if (typeof code === 'number' && code !== 0) {
    const message = String(result.message ?? 'Jimeng API returned an error');
    throw new Error(formatJimengBusinessError(code, message));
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

    const path = isImageToImage ? '/v1/images/compositions' : '/v1/images/generations';
    const endpointCandidates = getJimengEndpointCandidates(path);
    let data: JsonRecord | null = null;
    let endpoint = endpointCandidates[0];
    let lastError: unknown;

    for (let attempt = 0; attempt < endpointCandidates.length; attempt++) {
      endpoint = endpointCandidates[attempt];
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
      } catch (error) {
        lastError = error;
        continue;
      }

      try {
        data = await parseJimengResponse(response);
        break;
      } catch (error) {
        lastError = error;
        const canRetry = attempt < endpointCandidates.length - 1 && shouldRetryWithDirectEndpoint(error, endpoint);
        if (canRetry) continue;
        throw error;
      }
    }

    if (!data) {
      throw (lastError instanceof Error ? lastError : new Error(String(lastError ?? 'Jimeng request failed')));
    }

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

    const path = '/v1/videos/generations';
    const endpointCandidates = getJimengEndpointCandidates(path);
    let data: JsonRecord | null = null;
    let endpoint = endpointCandidates[0];
    let lastError: unknown;

    for (let attempt = 0; attempt < endpointCandidates.length; attempt++) {
      endpoint = endpointCandidates[attempt];
      let response: Response;
      const requestBody = {
        prompt: request.prompt,
        model: request.model,
        duration: request.duration ?? 5,
        resolution: request.resolution ?? '720p',
        ratio: request.ratio ?? '16:9',
        ...(mediaInputs.length > 0 ? { file_paths: mediaInputs.slice(0, 2) } : {}),
      };
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(requestBody),
        });
      } catch (error) {
        lastError = error;
        continue;
      }
      try {
        data = await parseJimengResponse(response);
        break;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        const isSeedanceModel = request.model.includes('seedance-2.0');
        const isSharkNotPass = errorMessage.toLowerCase().includes('shark not pass');
        if (isSeedanceModel && isSharkNotPass) {
          throw new Error(
            'Jimeng Seedance 模型不可用：当前账号/令牌未通过该模型能力校验（1019）。请切换到 jimeng-video-3.0/3.0-fast，或更换已开通 Seedance 的账号后重试。'
          );
        }
        lastError = error;
        const canRetry = attempt < endpointCandidates.length - 1 && shouldRetryWithDirectEndpoint(error, endpoint);
        if (canRetry) continue;
        throw error;
      }
    }

    if (!data) {
      throw (lastError instanceof Error ? lastError : new Error(String(lastError ?? 'Jimeng request failed')));
    }

    const rows = Array.isArray(data.data) ? data.data : [];
    const first = asRecord(rows[0]);
    const videoUrl = first && typeof first.url === 'string' ? first.url : undefined;
    if (!videoUrl) {
      throw new Error('Jimeng 返回结果中未包含可用视频 URL');
    }
    return { videoUrl, raw: data };
  }
}
