/**
 * Per-node executors for Run Group.
 * Each executor handles the API call + state updates for one generation type.
 */

import { CanvasItem, TextGenItem, ImageGenItem, VideoGenItem } from '@/types';
import { getOrInitTextLLM, DEFAULT_TEXT_LLM_MODEL } from '@/services/textllm';
import { initSeedream, getApiKey } from '@/services/seedream';
import { getOrInitSeedance } from '@/services/seedance';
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
// Image
// ---------------------------------------------------------------------------

export async function executeImageGen(
    item: ImageGenItem,
    updateItem: UpdateItemFn,
): Promise<void> {
    const prompt = item.prompt?.trim();
    if (!prompt) return;

    updateItem(item.id, { status: 'generating', progress: 0 });

    const apiKey = getApiKey();
    if (!apiKey) throw new Error('API Key 未配置');

    const seedream = initSeedream({ apiKey, useProxy: true });
    const result = await seedream.generateImage({
        prompt,
        image: item.inputImageUrl || undefined,
    });

    const imageUrls = extractImageUrlsFromResponse(result);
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
        const seedance = getOrInitSeedance();
        const result = await seedance.generateVideo({
            prompt,
            firstFrameUrl: item.videoFirstFrameUrl || item.inputImageUrl,
            lastFrameUrl: item.videoLastFrameUrl,
            referenceImageUrls: item.videoReferenceImageUrls?.length
                ? item.videoReferenceImageUrls
                : undefined,
            duration: item.duration || 5,
            resolution: item.videoQuality || '720p',
            ratio: 'adaptive',
            watermark: false,
            generateAudio: false,
        });

        if (!result.videoUrl) throw new Error('Seedance returned empty video url');
        clearInterval(timer);

        const baseUpdates: Partial<CanvasItem> = {
            status: 'completed', progress: 100,
            url: result.videoUrl,
            thumbnail: result.lastFrameUrl || item.thumbnail,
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
