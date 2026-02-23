import { CanvasItem } from '../../types';
import { ImageGenerateEvent } from '../../components/nodes/ImageGenNode';
import { VideoGenerateEvent } from '../../components/nodes/VideoGenNode';
import { TextGenerateEvent } from '../../components/nodes/TextGenNode';
import { TextGenItem } from '../../types';
import { getOrInitSeedance } from '../../services/seedance';
import { DEFAULT_TEXT_LLM_MODEL, getOrInitTextLLM } from '../../services/textllm';
import {
    computeSizeFromReference,
    IMAGE_GENERATE_SIZE_CONSTRAINTS,
    loadImageDimensions,
    loadVideoMetadata,
    normalizeDurationSeconds,
    VIDEO_GENERATE_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';

const DEFAULT_TEXT_SYSTEM_PROMPT =
    'You are a helpful writing assistant. Follow the user instruction exactly, keep the same language as the user, and do not force any fixed template unless explicitly requested.';

export const useNodeGeneration = (
    item: CanvasItem,
    onUpdateItem?: (id: string, updates: Partial<CanvasItem>) => void,
    onNodeCompleted?: (item: CanvasItem) => void,
    onOpenApiSettings?: () => void
) => {
    const updateCurrentItem = (updates: Partial<CanvasItem>) => {
        onUpdateItem?.(item.id, updates);
    };

    const markGenerating = (progress = 0) => updateCurrentItem({ status: 'generating', progress });
    const markError = () => updateCurrentItem({ status: 'error', progress: 0 });

    const handleGenerate = (event: ImageGenerateEvent) => {
        if (event.phase === 'start') {
            markGenerating();
            return;
        }

        if (event.phase === 'success') {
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
    };

    const handleVideoGenerate = async (event: VideoGenerateEvent) => {
        if (!event.prompt?.trim()) return;

        onUpdateItem?.(item.id, {
            prompt: event.prompt,
            duration: event.duration,
            videoQuality: event.quality,
        });

        markGenerating();

        // Polling period with fake progress
        let pseudoProgress = 0;
        const timer = setInterval(() => {
            pseudoProgress = Math.min(95, pseudoProgress + Math.random() * 6);
            onUpdateItem?.(item.id, { progress: pseudoProgress });
        }, 1200);

        try {
            const seedance = getOrInitSeedance();

            // Safe access for video generation properties
            const isVideoGen = item.type === 'video-gen';
            const firstFrameUrl = isVideoGen ? (item.videoFirstFrameUrl || item.inputImageUrl) : undefined;
            const lastFrameUrl = isVideoGen ? item.videoLastFrameUrl : undefined;

            // Safe access for videoReferenceImageUrls (only on VideoGenItem strictly, or we cast)
            // In our type definition, videoReferenceImageUrls is NOT defined on VideoGenItem yet?
            // Let's check the type definition I wrote. 
            // I missed `videoReferenceImageUrls` in VideoGenItem!
            // I need to add it to types first or cast here.
            // I'll cast for now to avoid context switching, or better: add it to types.
            // But I cannot modify types in this tool call.
            // I will assume it exists or use 'any' cast for this specific missing prop if needed.
            // actually, let's look at previous file view of types...
            // I defined `inputImages` but not `videoReferenceImageUrls`.
            // The original file had `videoReferenceImageUrls`.
            // I should add it to VideoGenItem in types/index.ts.
            // For now, I will use `(item as any).videoReferenceImageUrls` to unblock.
            const referenceImageUrls = (item as any).videoReferenceImageUrls && (item as any).videoReferenceImageUrls.length > 0
                ? (item as any).videoReferenceImageUrls
                : undefined;

            const inputDuration = 'duration' in item ? item.duration : undefined;
            const inputQuality = 'videoQuality' in item ? item.videoQuality : undefined;

            const result = await seedance.generateVideo({
                prompt: event.prompt,
                firstFrameUrl,
                lastFrameUrl,
                referenceImageUrls,
                duration: event.duration || inputDuration || 5,
                resolution: event.quality || inputQuality || '720p',
                ratio: 'adaptive',
                watermark: false,
                generateAudio: false,
            });

            if (!result.videoUrl) {
                throw new Error('Seedance returned empty video url');
            }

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
                    thumbnail: result.lastFrameUrl || ('thumbnail' in item ? item.thumbnail : undefined),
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
                    thumbnail: result.lastFrameUrl || ('thumbnail' in item ? item.thumbnail : undefined),
                };
                onUpdateItem?.(item.id, updates);
                onNodeCompleted?.({ ...item, ...updates });
            });
        } catch (error) {
            clearInterval(timer);
            console.error('Video generation error:', error);
            const message = error instanceof Error ? error.message : String(error);
            if (message.includes('API Key 未配置')) {
                onOpenApiSettings?.();
            }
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

                if (textItem.inputImageUrl) {
                    inputImages.push(textItem.inputImageUrl);
                }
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
                const message = error instanceof Error ? error.message : String(error);
                if (message.includes('API Key 未配置')) {
                    onOpenApiSettings?.();
                }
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
