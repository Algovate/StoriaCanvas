import { CONFIG } from '../config/constants';

const DEFAULT_BASE_URL = CONFIG.SURTOA.DEFAULT_ENDPOINT;
const DEFAULT_REASONING_EFFORT = "low";

export interface SurtoaVideoTaskRequest {
    prompt: string;
    imageUrls: string[];
    aspectRatio?: string;
    videoLength?: number;
    resolutionName?: string;
    preset?: string;
}

export interface SurtoaEvent {
    type: 'progress' | 'status' | 'resolved' | 'error';
    progress?: number;
    round?: number;
    roundCount?: number;
    message?: string;
    url?: string;
    html?: string;
}

export class SurtoaService {
    private apiKey: string;
    private baseUrl: string;

    constructor(apiKey: string, baseUrl: string = DEFAULT_BASE_URL) {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl;
    }

    private buildHeaders(): Record<string, string> {
        return this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {};
    }

    async startVideoTask(request: SurtoaVideoTaskRequest): Promise<string> {
        const url = `${this.baseUrl}/v1/function/video/start`;
        const headers: Record<string, string> = {
            ...this.buildHeaders(),
            "Content-Type": "application/json",
        };
        const response = await fetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify({
                prompt: request.prompt,
                image_urls: request.imageUrls,
                reasoning_effort: DEFAULT_REASONING_EFFORT,
                aspect_ratio: request.aspectRatio,
                video_length: request.videoLength,
                resolution_name: request.resolutionName,
                preset: request.preset,
            }),
        });

        if (!response.ok) {
            const body = await response.text();
            throw new Error(body || `Failed to create video task (${response.status})`);
        }

        const json = await response.json();
        if (!json?.task_id) {
            throw new Error("Missing task_id in video start response");
        }
        return String(json.task_id);
    }

    async streamVideoTask(
        taskId: string,
        onEvent: (event: SurtoaEvent) => void | Promise<void>,
        signal?: AbortSignal
    ): Promise<void> {
        const url = new URL(`${this.baseUrl}/v1/function/video/sse`);
        url.searchParams.set("task_id", taskId);
        url.searchParams.set("t", String(Date.now()));
        if (this.apiKey) {
            url.searchParams.set("function_key", this.apiKey);
        }

        const response = await fetch(url.toString(), {
            headers: { Accept: "text/event-stream" },
            signal,
        });

        if (!response.ok || !response.body) {
            throw new Error(`Video SSE stream failed for task ${taskId}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let contentBuffer = "";
        let resolvedUrl = "";

        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const chunks = buffer.split("\n\n");
            buffer = chunks.pop() ?? "";

            for (const chunk of chunks) {
                const dataLines = chunk
                    .split("\n")
                    .filter((line) => line.startsWith("data:"))
                    .map((line) => line.slice(5).trim());
                if (!dataLines.length) continue;

                const eventData = dataLines.join("\n");
                if (eventData === "[DONE]") return;

                let payload;
                try {
                    payload = JSON.parse(eventData);
                } catch {
                    continue;
                }

                if (payload?.error) {
                    await Promise.resolve(onEvent({ type: "error", message: payload.error }));
                    throw new Error(payload.error);
                }

                const choice = payload?.choices?.[0];
                const deltaContent = choice?.delta?.content || "";
                if (deltaContent) {
                    const progressInfo = this.parseDeltaProgress(deltaContent);
                    if (progressInfo !== null) {
                        await Promise.resolve(onEvent({ type: "progress", ...progressInfo }));
                    }
                    if (deltaContent.includes("超分辨率") || deltaContent.toLowerCase().includes("super resolution")) {
                        await Promise.resolve(onEvent({ type: "status", message: "super resolution in progress" }));
                    }

                    contentBuffer += deltaContent;
                    const info = this.extractVideoInfo(contentBuffer);
                    if (info?.url && info.url !== resolvedUrl) {
                        resolvedUrl = info.url;
                        await Promise.resolve(onEvent({ type: "resolved", url: resolvedUrl, html: info.html || "" }));
                    }
                }

                if (choice?.finish_reason === "stop") return;
            }
        }
    }

    private parseDeltaProgress(text: string) {
        const roundMatches = [...text.matchAll(/\[round=(\d+)\/(\d+)\]\s*progress=([0-9]+(?:\.[0-9]+)?)%/g)];
        if (roundMatches.length) {
            const match = roundMatches[roundMatches.length - 1];
            return {
                progress: Math.round(Number.parseFloat(match[3])),
                round: Number.parseInt(match[1], 10),
                roundCount: Number.parseInt(match[2], 10),
            };
        }
        const genericMatches = [...text.matchAll(/progress=([0-9]+(?:\.[0-9]+)?)%/g)];
        if (genericMatches.length) {
            return {
                progress: Math.round(Number.parseFloat(genericMatches[genericMatches.length - 1][1])),
                round: undefined,
                roundCount: undefined,
            };
        }
        const zhMatches = [...text.matchAll(/进度\s*(\d+)%/g)];
        if (zhMatches.length) {
            return {
                progress: Number.parseInt(zhMatches[zhMatches.length - 1][1], 10),
                round: undefined,
                roundCount: undefined,
            };
        }
        return null;
    }

    private extractVideoInfo(buffer: string) {
        if (!buffer) return null;

        const htmlMatches = buffer.match(/<video[\s\S]*?<\/video>/gi);
        if (htmlMatches?.length) {
            const lastHtml = htmlMatches[htmlMatches.length - 1];
            const sourceMatch = lastHtml.match(/<source[^>]+src="([^"]+)"/i);
            if (sourceMatch?.[1]) {
                return { url: sourceMatch[1], html: lastHtml };
            }
            const videoMatch = lastHtml.match(/<video[^>]+src="([^"]+)"/i);
            if (videoMatch?.[1]) {
                return { url: videoMatch[1], html: lastHtml };
            }
            return { html: lastHtml };
        }

        const mdMatches = [...buffer.matchAll(/\[video\]\(([^)]+)\)/g)];
        if (mdMatches.length) {
            return { url: mdMatches[mdMatches.length - 1][1] };
        }

        const urlMatches = buffer.match(/https?:\/\/[^\s<)]+/g);
        if (urlMatches?.length) {
            return { url: urlMatches[urlMatches.length - 1] };
        }

        return null;
    }
}

// Storage helpers
const API_KEY_STORAGE_KEY = CONFIG.SURTOA.STORAGE_KEYS.API_KEY;

export function saveSurtoaApiKey(apiKey: string): void {
    localStorage.setItem(API_KEY_STORAGE_KEY, apiKey);
}

export function getSurtoaApiKey(): string | null {
    return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function clearSurtoaApiKey(): void {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function hasSurtoaApiKey(): boolean {
    return !!getSurtoaApiKey();
}
