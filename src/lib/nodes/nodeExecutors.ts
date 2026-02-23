/**
 * Per-node executors for Run Group.
 * Each executor handles the API call + state updates for one generation type.
 */

import { CanvasItem, TextGenItem, ImageGenItem, VideoGenItem } from '@/types';
import { getOrInitTextLLM, DEFAULT_TEXT_LLM_MODEL } from '@/services/textllm';
import { getOrInitJimeng } from '@/services/jimeng';
import { getSeedream } from '@/services/seedream';
import { extractImageUrlsFromResponse } from '@/components/nodes/nodePresets';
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

type ModelProvider = 'jimeng' | 'volcengine';

interface ResolvedModel {
    provider: ModelProvider;
    model: string;
}

/**
 * Resolves the provider and model string from a canvas item.
 * Prefers the new `modelProvider` + `modelId` fields, but falls back
 * to inferring from the legacy `modelName` string for old saved data.
 */
function resolveImageModel(item: ImageGenItem): ResolvedModel {
    if (item.modelProvider && item.modelId) {
        return { provider: item.modelProvider, model: item.modelId };
    }
    // Legacy fallback: infer provider from modelName
    if (item.modelName === 'Seedream 4.5') {
        return { provider: 'volcengine', model: 'doubao-seedream-4-5-251128' };
    }
    return { provider: 'jimeng', model: item.modelName || '图片 4.1' };
}

function resolveVideoModel(item: VideoGenItem): ResolvedModel {
    if (item.modelProvider && item.modelId) {
        return { provider: item.modelProvider, model: item.modelId };
    }
    // Legacy fallback: map dash-style names to underscore API names
    const legacyModel = (item.modelName || 'seedance_2.0').replace(/-/g, '_');
    return { provider: 'jimeng', model: legacyModel };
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

    const jimengAspectRatio = item.width && item.height
        ? (item.width > item.height ? '16:9' : item.width < item.height ? '9:16' : '1:1')
        : '1:1';

    let imageUrls: string[] = [];

    const { provider, model } = resolveImageModel(item);

    if (provider === 'volcengine') {
        const seedream = getSeedream();
        if (!seedream) throw new Error('API Key 未配置或对应服务未初始化');
        const apiResult: any = await seedream.generateImage({
            prompt,
            image: item.inputImageUrl || undefined,
        });
        imageUrls = extractImageUrlsFromResponse(apiResult);
    } else {
        // provider === 'jimeng'
        const jimeng = getOrInitJimeng();
        const result = await jimeng.generateImage({
            prompt,
            image: item.inputImageUrl || undefined,
            model,
            aspect_ratio: jimengAspectRatio,
            image_count: item.imageBatchCount || 1,
        });
        imageUrls = result.imageUrls || [];
    }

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
        const { model } = resolveVideoModel(item);

        // Compute reference_type from materials
        const hasMaterials = !!(item.videoFirstFrameUrl || item.inputImageUrl ||
            item.videoLastFrameUrl ||
            (item.videoReferenceImageUrls && item.videoReferenceImageUrls.length > 0));
        let referenceType: 'omni' | 'first_last_frame' | 'smart_multi_frame' | undefined;
        if (hasMaterials) {
            if (item.videoFirstFrameUrl || item.inputImageUrl || item.videoLastFrameUrl) {
                referenceType = 'first_last_frame';
            } else if (item.videoReferenceImageUrls && item.videoReferenceImageUrls.length > 1) {
                referenceType = 'smart_multi_frame';
            } else {
                referenceType = 'omni';
            }
        }

        const jimeng = getOrInitJimeng();
        const result = await jimeng.generateVideo({
            prompt,
            firstFrameUrl: item.videoFirstFrameUrl || item.inputImageUrl,
            lastFrameUrl: item.videoLastFrameUrl,
            referenceImageUrls: item.videoReferenceImageUrls?.length ? item.videoReferenceImageUrls : undefined,
            duration: item.duration || 5,
            model,
            reference_type: referenceType,
            aspect_ratio: '16:9',
        });

        if (!result.videoUrl) throw new Error('Jimeng returned empty video url');
        clearInterval(timer);

        const baseUpdates: Partial<CanvasItem> = {
            status: 'completed', progress: 100,
            url: result.videoUrl,
            thumbnail: item.thumbnail, // Jimeng API doesn't return last frame URL explicitly yet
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
