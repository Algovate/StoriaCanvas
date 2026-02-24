/**
 * Per-node executors for Run Group.
 * Each executor handles the API call + state updates for one generation type.
 */

import type { CanvasItem, TextGenItem, ImageGenItem, VideoGenItem } from '@/types';
import { getOrInitTextLLM, DEFAULT_TEXT_LLM_MODEL } from '@/services/textllm';
import { getImageProvider, getVideoProvider } from '@/services/providers/registry';
import { getVideoGenRequestInputs } from '@/lib/utils/videoGenSync';
import {
    loadImageDimensions,
    loadVideoMetadata,
    computeSizeFromReference,
    normalizeDurationSeconds,
    IMAGE_GENERATE_SIZE_CONSTRAINTS,
    VIDEO_GENERATE_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';

export type UpdateItemFn = (id: string, updates: Partial<CanvasItem>) => void;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DEFAULT_TEXT_SYSTEM_PROMPT =
    'You are a helpful writing assistant. Follow the user instruction exactly, keep the same language as the user, and do not force any fixed template unless explicitly requested.';

// ---------------------------------------------------------------------------
// Text
// ---------------------------------------------------------------------------

export async function executeTextGen(
    item: TextGenItem,
    updateItem: UpdateItemFn,
): Promise<void> {
    const prompt = item.prompt?.trim();
    if (!prompt) return;

    updateItem(item.id, { status: 'generating', progress: 25, prompt });

    const textLLM = getOrInitTextLLM(DEFAULT_TEXT_LLM_MODEL);
    const text = await textLLM.generateText({
        prompt,
        systemPrompt: DEFAULT_TEXT_SYSTEM_PROMPT,
        temperature: 0.6,
    });

    updateItem(item.id, { status: 'completed', progress: 100, content: text, prompt });
}

// ---------------------------------------------------------------------------
// Model resolution helpers
// ---------------------------------------------------------------------------

const DEFAULT_IMAGE_MODEL_ID_BY_PROVIDER = {
    volcengine: 'doubao-seedream-4-5-251128',
    jimeng: 'jimeng-4.5',
} as const;
const DEFAULT_VIDEO_MODEL_ID_BY_PROVIDER = {
    volcengine: 'doubao-seedance-1-5-pro-251215',
    jimeng: 'jimeng-video-3.0',
} as const;

function resolveImageModel(item: ImageGenItem): string {
    if (item.modelId) return item.modelId;
    return DEFAULT_IMAGE_MODEL_ID_BY_PROVIDER[item.modelProvider || 'volcengine'];
}

function resolveVideoModel(item: VideoGenItem): string {
    if (item.modelId) return item.modelId;
    return DEFAULT_VIDEO_MODEL_ID_BY_PROVIDER[item.modelProvider || 'volcengine'];
}

function resolveImageProvider(item: ImageGenItem) {
    return item.modelProvider || 'volcengine';
}

function resolveVideoProvider(item: VideoGenItem) {
    return item.modelProvider || 'volcengine';
}

// ---------------------------------------------------------------------------
// Image
// ---------------------------------------------------------------------------

export async function executeImageGen(
    item: ImageGenItem,
    updateItem: UpdateItemFn,
): Promise<void> {
    const prompt = item.prompt?.trim();
    if (!prompt) return;

    updateItem(item.id, { status: 'generating', progress: 0 });

    const model = resolveImageModel(item);
    const provider = resolveImageProvider(item);
    const primaryInputImage = item.inputImages?.[0]?.url;
    const imageProvider = getImageProvider(provider);
    const imageResult = await imageProvider.generateImage({
        prompt,
        model,
        inputImageUrl: primaryInputImage || undefined,
        batchCount: item.imageBatchCount || 1,
        width: item.width,
        height: item.height,
    });
    const imageUrls = imageResult.imageUrls;

    const imageUrl = imageUrls[0];
    if (!imageUrl) throw new Error('无法解析 API 图像响应');

    const baseUpdates: Partial<CanvasItem> = {
        status: 'completed', progress: 100,
        url: imageUrl, thumbnail: imageUrl,
        imageBatchCount: Math.max(1, Math.min(4, imageUrls.length || 1)) as 1 | 2 | 3 | 4,
        imageUrls, imageActiveIndex: 0,
        imageCollapsed: imageUrls.length > 1,
    };

    try {
        const { width: naturalW, height: naturalH } = await loadImageDimensions(imageUrl);
        const { width, height } = computeSizeFromReference(
            naturalW, naturalH,
            Math.max(item.width, item.height),
            IMAGE_GENERATE_SIZE_CONSTRAINTS,
        );
        updateItem(item.id, { ...baseUpdates, width, height });
    } catch {
        updateItem(item.id, baseUpdates);
    }
}

// ---------------------------------------------------------------------------
// Video
// ---------------------------------------------------------------------------

export async function executeVideoGen(
    item: VideoGenItem,
    updateItem: UpdateItemFn,
): Promise<void> {
    const prompt = item.prompt?.trim();
    if (!prompt) return;

    updateItem(item.id, { status: 'generating', progress: 0 });

    // Pseudo-progress timer
    let pseudoProgress = 0;
    const timer = setInterval(() => {
        pseudoProgress = Math.min(95, pseudoProgress + Math.random() * 6);
        updateItem(item.id, { progress: pseudoProgress });
    }, 1200);

    try {
        const model = resolveVideoModel(item);
        const provider = resolveVideoProvider(item);
        const videoInputs = getVideoGenRequestInputs(item);

        const videoProvider = getVideoProvider(provider);
        const result = await videoProvider.generateVideo({
            prompt,
            model,
            firstFrameUrl: videoInputs.firstFrameUrl,
            lastFrameUrl: videoInputs.lastFrameUrl,
            referenceImageUrls: videoInputs.referenceImageUrls,
            duration: item.duration || 5,
            resolution: item.videoQuality || '720p',
            ratio: item.videoRatio ?? '16:9',
        });

        clearInterval(timer);

        const baseUpdates: Partial<CanvasItem> = {
            status: 'completed', progress: 100,
            url: result.videoUrl,
            thumbnail: item.thumbnail,
        };

        try {
            const { width: naturalW, height: naturalH, duration } = await loadVideoMetadata(result.videoUrl);
            const { width, height } = computeSizeFromReference(
                naturalW, naturalH,
                Math.max(item.width, item.height),
                VIDEO_GENERATE_SIZE_CONSTRAINTS,
            );
            updateItem(item.id, {
                ...baseUpdates,
                duration: normalizeDurationSeconds(duration, item.duration || 5),
                width, height,
            });
        } catch {
            updateItem(item.id, baseUpdates);
        }
    } catch (error) {
        clearInterval(timer);
        throw error;
    }
}

// ---------------------------------------------------------------------------
// Dispatcher
// ---------------------------------------------------------------------------

export async function executeNode(
    item: CanvasItem,
    updateItem: UpdateItemFn,
): Promise<void> {
    switch (item.type) {
        case 'text-gen': return executeTextGen(item, updateItem);
        case 'image-gen': return executeImageGen(item, updateItem);
        case 'video-gen': return executeVideoGen(item, updateItem);
    }
}
