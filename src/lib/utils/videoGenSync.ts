import { CanvasItem, VideoGenItem } from '@/types';

interface MediaTypeClassification {
    isVideo: boolean;
    isAudio: boolean;
    isImage: boolean;
}

interface VideoGenInputs {
    videoUrl?: string;
    audioUrl?: string;
    firstFrameUrl?: string;
    lastFrameUrl?: string;
    referenceImages: string[];
}

const VIDEO_TYPES = new Set<CanvasItem['type']>(['video', 'video-gen', 'video-display', 'video-editor']);
const AUDIO_TYPES = new Set<CanvasItem['type']>(['audio-display']);

/**
 * Classify the media type of a source item
 */
export const classifyMediaType = (sourceItem: CanvasItem | undefined): MediaTypeClassification => {
    if (!sourceItem) {
        return { isVideo: false, isAudio: false, isImage: false };
    }

    const isVideo = VIDEO_TYPES.has(sourceItem.type);
    const isAudio = AUDIO_TYPES.has(sourceItem.type);
    const isImage = !isVideo && !isAudio;

    return { isVideo, isAudio, isImage };
};

/**
 * Extract VideoGen inputs from connections
 */
export const extractVideoGenInputs = (
    connections: Array<{ sourceId: string; targetPort?: string }>,
    items: CanvasItem[],
    sourceMediaById: Map<string, string>
): VideoGenInputs => {
    const inputs: VideoGenInputs = {
        referenceImages: []
    };

    const pushReferenceImage = (url: string) => {
        inputs.referenceImages.push(url);
    };

    connections.forEach((conn) => {
        const media = sourceMediaById.get(conn.sourceId);
        if (!media) return;

        const sourceItem = items.find(i => i.id === conn.sourceId);
        const { isVideo, isAudio, isImage } = classifyMediaType(sourceItem);
        const role = conn.targetPort || 'input';

        // Handle specific port connections
        if (role === 'last_frame') {
            if (isImage && !inputs.lastFrameUrl) {
                inputs.lastFrameUrl = media;
            }
            return;
        }

        if (role === 'reference_image') {
            if (isImage) pushReferenceImage(media);
            return;
        }

        // Handle generic input port
        if (isVideo && !inputs.videoUrl) {
            inputs.videoUrl = media;
        } else if (isAudio && !inputs.audioUrl) {
            inputs.audioUrl = media;
        } else if (isImage) {
            if (!inputs.firstFrameUrl) {
                inputs.firstFrameUrl = media;
            } else {
                pushReferenceImage(media);
            }
        }
    });

    return inputs;
};

/**
 * Check if VideoGen item needs update
 */
export const shouldUpdateVideoGen = (
    item: VideoGenItem,
    inputs: VideoGenInputs,
    seedText: string | undefined
): boolean => {
    const uniqueRefs = Array.from(new Set(inputs.referenceImages));
    const prevRefs = item.videoReferenceImageUrls || [];

    const vChanged = item.inputVideoUrl !== inputs.videoUrl;
    const aChanged = item.inputAudioUrl !== inputs.audioUrl;
    const ffChanged = item.videoFirstFrameUrl !== inputs.firstFrameUrl;
    const lfChanged = item.videoLastFrameUrl !== inputs.lastFrameUrl;
    const refsChanged = prevRefs.length !== uniqueRefs.length || !prevRefs.every((u, i) => u === uniqueRefs[i]);
    const promptChanged = seedText && item.prompt !== seedText;
    const hasLegacyField = item.inputImageUrl !== undefined;

    const allImageUrls = inputs.firstFrameUrl ? [inputs.firstFrameUrl, ...uniqueRefs] : uniqueRefs;
    const prevInputImagesLength = item.inputImages?.length || 0;
    const inputImagesChanged = prevInputImagesLength !== allImageUrls.length;

    return vChanged || aChanged || ffChanged || lfChanged || refsChanged || promptChanged || hasLegacyField || inputImagesChanged;
};

/**
 * Build updated VideoGen item
 */
export const buildUpdatedVideoGen = (
    item: VideoGenItem,
    inputs: VideoGenInputs,
    seedText: string | undefined
): VideoGenItem => {
    const uniqueRefs = Array.from(new Set(inputs.referenceImages));
    const allImageUrls: string[] = [];
    if (inputs.firstFrameUrl) allImageUrls.push(inputs.firstFrameUrl);
    allImageUrls.push(...uniqueRefs);

    return {
        ...item,
        inputVideoUrl: inputs.videoUrl,
        inputAudioUrl: inputs.audioUrl,
        videoFirstFrameUrl: inputs.firstFrameUrl,
        videoLastFrameUrl: inputs.lastFrameUrl,
        videoReferenceImageUrls: uniqueRefs,
        inputImages: allImageUrls.map((url, i) => ({ id: `ref-${i}`, url })),
        inputImageUrl: undefined, // Clear legacy field
        prompt: seedText || item.prompt,
    };
};
