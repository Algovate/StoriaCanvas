import type { CanvasItem, TextGenItem } from '../../types';
import type { ImageGenerateEvent } from '../../components/nodes/ImageGenNode';
import type { VideoGenerateEvent } from '../../components/nodes/VideoGenNode';
import type { TextGenerateEvent } from '../../components/nodes/TextGenNode';
import { DEFAULT_TEXT_LLM_MODEL, getOrInitTextLLM } from '../../services/textllm';
import { getImageProvider, getVideoProvider } from '@/services/providers/registry';
import {
    computeSizeFromReference,
    IMAGE_GENERATE_SIZE_CONSTRAINTS,
    loadImageDimensions,
    loadVideoMetadata,
    normalizeDurationSeconds,
    VIDEO_GENERATE_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';
import { getVideoGenRequestInputs } from '@/lib/utils/videoGenSync';

const DEFAULT_TEXT_SYSTEM_PROMPT =
    'You are a helpful writing assistant. Follow the user instruction exactly, keep the same language as the user, and do not force any fixed template unless explicitly requested.';

export const useNodeGeneration = (
    item: CanvasItem,
    onUpdateItem?: (id: string, updates: Partial<CanvasItem>) => void,
    onNodeCompleted?: (item: CanvasItem) => void,
    onOpenApiSettings?: () => void,
    onGenerationError?: (message: string) => void,
) => {
    const updateCurrentItem = (updates: Partial<CanvasItem>) => {
        onUpdateItem?.(item.id, updates);
    };

    const markGenerating = (progress = 0) => updateCurrentItem({ status: 'generating', progress });
    const markError = () => updateCurrentItem({ status: 'error', progress: 0 });
    const getErrorMessage = (error: unknown, fallback: string) =>
        (error instanceof Error ? error.message : String(error || fallback)) || fallback;

    const handleGenerate = (event: ImageGenerateEvent) => {
        if (event.phase === 'start') {
            markGenerating();
            return;
        }

        if (event.phase === 'progress') {
            const nextProgress = Math.max(0, Math.min(99, event.progress));
            markGenerating(nextProgress);
            return;
        }

        if (event.phase === 'success') {
            const modelProvider = item.type === 'image-gen' ? item.modelProvider : undefined;
            const imageProvider = getImageProvider(modelProvider);
            
            const nextImageUrls = event.imageUrls && event.imageUrls.length > 0 ? event.imageUrls : [event.imageUrl];
            const resolvedBatchCount = Math.max(
                1,
                Math.min(4, event.batchCount ?? nextImageUrls.length)
            ) as 1 | 2 | 3 | 4;
            const successBase = {
                status: 'completed' as const,
                progress: 100,
                url: event.imageUrl,
                thumbnail: event.imageUrl,
                imageBatchCount: resolvedBatchCount,
                imageUrls: nextImageUrls,
                imageActiveIndex: 0,
                imageCollapsed: nextImageUrls.length > 1,
            };

            // Safe access for image-gen properties if they exist
            // (onUpdateItem handles Partial<CanvasItem> so we just pass the object)
            // But we need to check item.width/height which are Base properties (OK)
            loadImageDimensions(event.imageUrl).then(({ width: naturalW, height: naturalH }) => {
                const { width: targetWidth, height: targetHeight } = computeSizeFromReference(
                    naturalW,
                    naturalH,
                    Math.max(item.width, item.height),
                    IMAGE_GENERATE_SIZE_CONSTRAINTS,
                );
                const heightOffset = 30; // Compensate for title bar height
                const finalHeight = targetHeight + heightOffset;

                onUpdateItem?.(item.id, {
                    ...successBase,
                    width: targetWidth,
                    height: finalHeight,
                });
                onNodeCompleted?.({
                    ...item,
                    ...successBase,
                    width: targetWidth,
                    height: finalHeight,
                });
            }).catch(() => {
                onUpdateItem?.(item.id, successBase);
                onNodeCompleted?.({ ...item, ...successBase });
            });
            return;
        }

        markError();
        if (event.reason) {
            onGenerationError?.(event.reason);
        }
    };

    const handleVideoGenerate = async (event: VideoGenerateEvent) => {
        if (!event.prompt?.trim()) return;

        onUpdateItem?.(item.id, {
            prompt: event.prompt,
            duration: event.duration,
            videoQuality: event.quality,
            videoRatio: event.ratio,
            videoReferenceType: event.referenceType,
            // Persist the selected model so Run Group (nodeExecutors) also picks it up
            modelId: event.modelOption.model,
            modelProvider: event.modelOption.provider,
        });

        markGenerating();

        // Polling period with fake progress
        let pseudoProgress = 0;
        const timer = setInterval(() => {
            pseudoProgress = Math.min(95, pseudoProgress + Math.random() * 6);
            onUpdateItem?.(item.id, { progress: pseudoProgress });
        }, 1200);

        try {
            const videoProvider = getVideoProvider(event.modelOption.provider);
            const inputDuration = 'duration' in item ? item.duration : undefined;

            // Safe access for video generation properties
            const videoInputs = item.type === 'video-gen'
                ? getVideoGenRequestInputs(item)
                : {};

            const result = await videoProvider.generateVideo({
                prompt: event.prompt,
                model: event.modelOption.model,
                firstFrameUrl: videoInputs.firstFrameUrl,
                lastFrameUrl: videoInputs.lastFrameUrl,
                referenceImageUrls: videoInputs.referenceImageUrls,
                duration: event.duration || inputDuration || 5,
                resolution: event.quality || '720p',
                ratio: event.ratio,
            });

            clearInterval(timer);
            loadVideoMetadata(result.videoUrl).then(({ width: naturalW, height: naturalH, duration }) => {
                const { width: targetWidth, height: targetHeight } = computeSizeFromReference(
                    naturalW,
                    naturalH,
                    Math.max(item.width, item.height),
                    VIDEO_GENERATE_SIZE_CONSTRAINTS,
                );
                const durationProp = 'duration' in item ? item.duration : undefined;
                const safeDuration = normalizeDurationSeconds(duration, event.duration || durationProp || 5);
                const heightOffset = 30; // Compensate for title bar
                const finalHeight = targetHeight + heightOffset;

                const updates = {
                    status: 'completed' as const,
                    progress: 100,
                    url: result.videoUrl,
                    thumbnail: 'thumbnail' in item ? item.thumbnail : undefined,
                    duration: safeDuration,
                    width: targetWidth,
                    height: finalHeight,
                };
                onUpdateItem?.(item.id, updates);
                onNodeCompleted?.({ ...item, ...updates });
            }).catch(() => {
                const updates = {
                    status: 'completed' as const,
                    progress: 100,
                    url: result.videoUrl,
                    thumbnail: 'thumbnail' in item ? item.thumbnail : undefined,
                };
                onUpdateItem?.(item.id, updates);
                onNodeCompleted?.({ ...item, ...updates });
            });
        } catch (error) {
            clearInterval(timer);
            console.error('Video generation error:', error);
            const message = getErrorMessage(error, '视频生成失败');
            if (message.includes('API Key 未配置')) {
                onOpenApiSettings?.();
            }
            onGenerationError?.(message);
            markError();
        }
    };

    const handleTextGenerate = async (event: TextGenerateEvent) => {
        if (event.phase === 'start') {
            const prompt = event.prompt?.trim();
            if (!prompt) return;
            updateCurrentItem({ status: 'generating', progress: 25, prompt });
            try {
                const textLLM = getOrInitTextLLM(DEFAULT_TEXT_LLM_MODEL);

                // Extract images from item if it's a TextGenItem
                const textItem = item as TextGenItem;
                const inputImages: string[] = [];

                if (textItem.inputImages && textItem.inputImages.length > 0) {
                    textItem.inputImages.forEach((img: { url: string }) => {
                        if (img.url && !inputImages.includes(img.url)) {
                            inputImages.push(img.url);
                        }
                    });
                }

                const inputVideos: string[] = [];
                if (textItem.inputVideoUrl) {
                    inputVideos.push(textItem.inputVideoUrl);
                }

                const text = await textLLM.generateText({
                    prompt,
                    systemPrompt: DEFAULT_TEXT_SYSTEM_PROMPT,
                    temperature: 0.6,
                    images: inputImages.length > 0 ? inputImages : undefined,
                    videos: inputVideos.length > 0 ? inputVideos : undefined,
                });
                const updates = { status: 'completed' as const, progress: 100, content: text, prompt };
                onUpdateItem?.(item.id, updates);
                onNodeCompleted?.({ ...item, ...updates });
            } catch (error) {
                const message = getErrorMessage(error, '文本生成失败');
                if (message.includes('API Key 未配置')) {
                    onOpenApiSettings?.();
                }
                onGenerationError?.(message);
                onUpdateItem?.(item.id, { content: message || '文本生成失败' });
                markError();
            }
            return;
        }
        if (event.phase === 'success') {
            const updates = { status: 'completed' as const, progress: 100, content: event.text };
            onUpdateItem?.(item.id, updates);
            onNodeCompleted?.({ ...item, ...updates });
            return;
        }
        markError();
    };

    return {
        handleGenerate,
        handleVideoGenerate,
        handleTextGenerate,
    };
};
