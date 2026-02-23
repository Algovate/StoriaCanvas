/**
 * Service for interacting with a local jimeng-relay server.
 */

export interface JimengGenerateVideoRequest {
    prompt: string;
    firstFrameUrl?: string; // or an image URL
    lastFrameUrl?: string;
    referenceImageUrls?: string[];
    duration?: number;
    model?: string;
    aspect_ratio?: string;
    reference_type?: 'omni' | 'first_last_frame' | 'smart_multi_frame' | 'subject';
}

export interface JimengGenerateImageRequest {
    prompt: string;
    image?: string; // Reference image
    image_count?: number;
    model?: string;
    aspect_ratio?: string;
}

export interface JimengJob {
    id: string;
    status: 'pending' | 'accepted' | 'processing' | 'completed' | 'failed' | 'cancelled';
    stage: string;
    result?: {
        video_url?: string;
        image_urls?: string[];
    } | null;
    error?: {
        code: string;
        message: string;
    } | null;
}

export interface JimengGenerateResult {
    jobId: string;
    videoUrl?: string;
    imageUrls?: string[];
}

export class JimengService {
    private endpoint: string;

    constructor(endpoint = 'http://localhost:3456') {
        this.endpoint = endpoint;
    }

    private async sleep(ms: number): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve, ms));
    }

    async checkHealth(): Promise<boolean> {
        try {
            const res = await fetch(`${this.endpoint}/api/health`);
            if (res.ok) {
                const data = await res.json();
                return data.status === 'ok' && data.agent_connected === true;
            }
            return false;
        } catch {
            return false;
        }
    }

    private async pollJob(jobId: string, options: { pollIntervalMs?: number; maxPollCount?: number } = {}): Promise<JimengGenerateResult> {
        const pollIntervalMs = options.pollIntervalMs ?? 3000;
        const maxPollCount = options.maxPollCount ?? 200;

        for (let i = 0; i < maxPollCount; i += 1) {
            const response = await fetch(`${this.endpoint}/api/jobs/${jobId}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch job status: ${response.status}`);
            }

            const job: JimengJob = await response.json();

            if (job.status === 'completed') {
                return {
                    jobId,
                    videoUrl: job.result?.video_url,
                    imageUrls: job.result?.image_urls,
                };
            }

            if (job.status === 'failed' || job.status === 'cancelled') {
                const msg = job.error?.message || job.error?.code || 'Unknown error';
                throw new Error(`Jimeng job ${job.status}: ${msg}`);
            }

            await this.sleep(pollIntervalMs);
        }

        throw new Error(`Jimeng job timeout: ${jobId}`);
    }

    async generateVideo(
        request: JimengGenerateVideoRequest,
        options: { pollIntervalMs?: number; maxPollCount?: number } = {}
    ): Promise<JimengGenerateResult> {
        const materials: Record<string, string> = {};
        let promptWithRefs = request.prompt;

        if (request.firstFrameUrl) {
            materials['first_frame'] = request.firstFrameUrl;
            // We do not append it to text prompt if we intend to use the materials mapping, but in Jimeng we likely need to inject tags.
            // E.g. prompt can already have @first_frame. If not, maybe append.
            // The API docs say: `@name` tokens in the prompt or Array format. 
            // If we use string prompt, we can inject @first_frame.
            if (!promptWithRefs.includes('@first_frame')) {
                promptWithRefs = `@first_frame ` + promptWithRefs;
            }
        }

        if (request.lastFrameUrl) {
            materials['last_frame'] = request.lastFrameUrl;
            if (!promptWithRefs.includes('@last_frame')) {
                promptWithRefs += ` @last_frame`;
            }
        }

        if (request.referenceImageUrls && request.referenceImageUrls.length > 0) {
            request.referenceImageUrls.forEach((url, i) => {
                const key = `ref_${i}`;
                materials[key] = url;
                if (!promptWithRefs.includes(`@${key}`)) {
                    promptWithRefs += ` @${key}`;
                }
            });
        }

        const payload = {
            prompt: promptWithRefs,
            materials: Object.keys(materials).length > 0 ? materials : undefined,
            model: request.model || 'seedance_2.0',
            duration: request.duration || 5,
            aspect_ratio: request.aspect_ratio || '16:9',
            reference_type: request.reference_type,
        };

        const response = await fetch(`${this.endpoint}/api/generate/video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let message = errorText;
            try {
                const json = JSON.parse(errorText);
                if (json.error?.message) message = json.error.message;
            } catch { }
            throw new Error(`Jimeng create video task failed: ${response.status} - ${message}`);
        }

        const job = await response.json();
        return this.pollJob(job.id, options);
    }

    async generateImage(
        request: JimengGenerateImageRequest,
        options: { pollIntervalMs?: number; maxPollCount?: number } = {}
    ): Promise<JimengGenerateResult> {
        const materials: Record<string, string> = {};
        let promptWithRefs = request.prompt;

        if (request.image) {
            materials['ref_img'] = request.image;
            if (!promptWithRefs.includes('@ref_img')) {
                promptWithRefs += ` @ref_img`;
            }
        }

        const payload = {
            prompt: promptWithRefs,
            materials: Object.keys(materials).length > 0 ? materials : undefined,
            model: request.model || '图片 4.1',
            image_count: request.image_count || 1,
            aspect_ratio: request.aspect_ratio || '16:9',
        };

        const response = await fetch(`${this.endpoint}/api/generate/image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorText = await response.text();
            let message = errorText;
            try {
                const json = JSON.parse(errorText);
                if (json.error?.message) message = json.error.message;
            } catch { }
            throw new Error(`Jimeng create image task failed: ${response.status} - ${message}`);
        }

        const job = await response.json();
        return this.pollJob(job.id, options);
    }
}

let jimengInstance: JimengService | null = null;

export function getOrInitJimeng(endpoint?: string): JimengService {
    if (jimengInstance) return jimengInstance;
    jimengInstance = new JimengService(endpoint);
    return jimengInstance;
}
