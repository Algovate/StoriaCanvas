import { getApiKey } from './seedream';

export const DEFAULT_TEXT_LLM_MODEL = 'doubao-seed-2-0-lite-260215';

export interface TextLLMConfig {
  apiKey: string;
  endpoint?: string;
  useProxy?: boolean;
  model?: string;
}

export interface TextGenerateRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  images?: string[];
  videos?: string[];
}

interface AttemptResult {
  response: Response;
  endpoint: string;
}

interface ParsedError {
  code?: string;
  message?: string;
}

export class TextLLMService {
  private config: TextLLMConfig;

  constructor(config: TextLLMConfig) {
    this.config = {
      endpoint: config.useProxy ? '/api/volcengine' : 'https://ark.cn-beijing.volces.com',
      apiKey: config.apiKey,
      model: config.model || DEFAULT_TEXT_LLM_MODEL,
    };
  }

  private getEndpoint(): string {
    return this.config.endpoint || 'https://ark.cn-beijing.volces.com';
  }

  private buildMessages(prompt: string, request: TextGenerateRequest) {
    const messages: Array<{ role: 'system' | 'user'; content: string | Array<any> }> = [];

    if (request.systemPrompt?.trim()) {
      messages.push({ role: 'system', content: request.systemPrompt.trim() });
    }

    if (request.images && request.images.length > 0) {
      // Multimodal message format (OpenAI compatible)
      const content: Array<any> = [
        { type: 'text', text: prompt }
      ];

      request.images.forEach(url => {
        content.push({
          type: 'image_url',
          image_url: {
            url: url
          }
        });
      });

      if (request.videos && request.videos.length > 0) {
        request.videos.forEach(url => {
          content.push({
            type: 'video_url',
            video_url: {
              url: url
            }
          });
        });
      }

      messages.push({ role: 'user', content });
    } else if (request.videos && request.videos.length > 0) {
      // Video only (no images)
      const content: Array<any> = [
        { type: 'text', text: prompt }
      ];
      request.videos.forEach(url => {
        content.push({
          type: 'video_url',
          video_url: {
            url: url
          }
        });
      });
      messages.push({ role: 'user', content });
    } else {
      // Standard text message
      messages.push({ role: 'user', content: prompt });
    }

    return messages;
  }

  private async requestResponses(prompt: string, request: TextGenerateRequest): Promise<AttemptResult> {
    const endpoint = `${this.getEndpoint()}/api/v3/responses`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: request.temperature ?? 0.6,
        input: this.buildMessages(prompt, request),
      }),
    });
    return { response, endpoint };
  }

  private async requestChat(prompt: string, request: TextGenerateRequest): Promise<AttemptResult> {
    const endpoint = `${this.getEndpoint()}/api/v3/chat/completions`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: request.temperature ?? 0.6,
        messages: this.buildMessages(prompt, request),
      }),
    });
    return { response, endpoint };
  }

  private async requestCompletion(prompt: string, request: TextGenerateRequest): Promise<AttemptResult> {
    const endpoint = `${this.getEndpoint()}/api/v3/completions`;
    const system = request.systemPrompt?.trim() ? `${request.systemPrompt.trim()}\n\n` : '';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        temperature: request.temperature ?? 0.6,
        prompt: `${system}${prompt}`,
      }),
    });
    return { response, endpoint };
  }

  private shouldTryNext(status: number): boolean {
    // Retry fallback on recoverable endpoint errors; stop on auth/rate-limit errors.
    if (status === 401 || status === 403) return false;
    if (status === 429) return false;
    if (status >= 500) return true;
    if (status === 404 || status === 405 || status === 400 || status === 422) return true;
    return false;
  }

  private parseError(errorText: string): ParsedError {
    if (!errorText) return {};
    try {
      const parsed = JSON.parse(errorText) as { error?: { code?: string; message?: string } };
      return {
        code: parsed?.error?.code,
        message: parsed?.error?.message,
      };
    } catch {
      return {};
    }
  }

  private extractText(data: unknown): string {
    if (!data || typeof data !== 'object') return '';
    const obj = data as Record<string, unknown>;

    if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
      return obj.output_text.trim();
    }

    const choices = Array.isArray(obj.choices) ? obj.choices : [];
    if (choices.length > 0 && choices[0] && typeof choices[0] === 'object') {
      const first = choices[0] as Record<string, unknown>;
      const text = first.text;
      if (typeof text === 'string' && text.trim()) return text.trim();

      const message = first.message;
      if (message && typeof message === 'object') {
        const content = (message as Record<string, unknown>).content;
        if (typeof content === 'string' && content.trim()) return content.trim();
        if (Array.isArray(content)) {
          const joined = content
            .map((item) => {
              if (!item || typeof item !== 'object') return '';
              const textValue = (item as Record<string, unknown>).text;
              return typeof textValue === 'string' ? textValue : '';
            })
            .filter(Boolean)
            .join('\n')
            .trim();
          if (joined) return joined;
        }
      }
    }

    const output = Array.isArray(obj.output) ? obj.output : [];
    if (output.length > 0) {
      const pieces: string[] = [];
      output.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        const itemObj = item as Record<string, unknown>;
        const itemType = itemObj.type;
        if (itemType !== 'message') return;
        const content = itemObj.content;
        if (!Array.isArray(content)) return;
        content.forEach((segment) => {
          if (!segment || typeof segment !== 'object') return;
          const segmentObj = segment as Record<string, unknown>;
          const segmentType = segmentObj.type;
          if (segmentType !== 'output_text' && segmentType !== 'text') return;
          const text = segmentObj.text;
          if (typeof text === 'string' && text.trim()) {
            pieces.push(text.trim());
          }
        });
      });
      if (pieces.length > 0) return pieces.join('\n');
    }

    return '';
  }

  async generateText(request: TextGenerateRequest): Promise<string> {
    const prompt = request.prompt?.trim();
    if (!prompt) return '';

    const attempts: Array<() => Promise<AttemptResult>> = [
      () => this.requestResponses(prompt, request),
      () => this.requestChat(prompt, request),
      () => this.requestCompletion(prompt, request),
    ];

    const errors: string[] = [];

    for (const attempt of attempts) {
      const { response, endpoint } = await attempt();

      if (response.ok) {
        const data = await response.json();
        const text = this.extractText(data);
        if (text) return text;
        errors.push(`[${endpoint}] 200 but missing content`);
        continue;
      }

      const errorText = await response.text();
      console.error(`Text LLM error from ${endpoint}:`, errorText);
      const parsedError = this.parseError(errorText);
      errors.push(`[${endpoint}] ${response.status} ${parsedError.message || errorText}`);

      if (parsedError.code === 'ModelNotOpen') {
        throw new Error(
          `模型未开通：${this.config.model}。请在火山引擎 Ark 控制台开通该模型，或切换为已开通模型。`,
        );
      }

      if (!this.shouldTryNext(response.status)) {
        break;
      }
    }

    throw new Error(`Text LLM failed: ${errors.join(' | ')}`);
  }
}

let textLLMInstance: TextLLMService | null = null;

export function initTextLLM(config: TextLLMConfig): TextLLMService {
  textLLMInstance = new TextLLMService(config);
  return textLLMInstance;
}

export function getTextLLM(): TextLLMService | null {
  return textLLMInstance;
}

export function getOrInitTextLLM(model = DEFAULT_TEXT_LLM_MODEL): TextLLMService {
  if (textLLMInstance) return textLLMInstance;
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('API Key 未配置');
  return initTextLLM({ apiKey, useProxy: true, model });
}
