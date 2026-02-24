import type { CanvasItem, VideoGenItem } from '@/types';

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

export const composeVideoImageInputs = (
    firstFrameUrl?: string,
    referenceImageUrls: string[] = [],
    idPrefix = 'ref',
): {
    videoFirstFrameUrl?: string;
    videoReferenceImageUrls: string[];
    inputImages: Array<{ id: string; url: string }>;
} => {
    const refs = Array.from(new Set(referenceImageUrls.filter(Boolean)));
    const inputImages: Array<{ id: string; url: string }> = [];
    if (firstFrameUrl) inputImages.push({ id: `${idPrefix}-first`, url: firstFrameUrl });
    refs.forEach((url, index) => {
        inputImages.push({ id: `${idPrefix}-${index}`, url });
    });
    return {
        videoFirstFrameUrl: firstFrameUrl,
        videoReferenceImageUrls: refs,
        inputImages,
    };
};

export const clearVideoImageInputs = (): Pick<
    VideoGenItem,
    'inputImages' | 'videoFirstFrameUrl' | 'videoLastFrameUrl' | 'videoReferenceImageUrls'
> => ({
    inputImages: [],
    videoFirstFrameUrl: undefined,
    videoLastFrameUrl: undefined,
    videoReferenceImageUrls: [],
});

export const getVideoGenRequestInputs = (
    item: Pick<VideoGenItem, 'videoFirstFrameUrl' | 'videoLastFrameUrl' | 'videoReferenceImageUrls'>,
): {
    firstFrameUrl?: string;
    lastFrameUrl?: string;
    referenceImageUrls?: string[];
} => ({
    firstFrameUrl: item.videoFirstFrameUrl,
    lastFrameUrl: item.videoLastFrameUrl,
    referenceImageUrls: item.videoReferenceImageUrls?.length ? item.videoReferenceImageUrls : undefined,
});

const areSameStringLists = (a: string[], b: string[]): boolean =>
    a.length === b.length && a.every((value, index) => value === b[index]);

const getInputImageUrls = (item: VideoGenItem): string[] =>
    (item.inputImages || []).map((entry) => entry.url).filter(Boolean);

export const hasVideoImageInputsChanged = (
    item: VideoGenItem,
    inputs: Pick<VideoGenInputs, 'firstFrameUrl' | 'lastFrameUrl' | 'referenceImages'>,
): boolean => {
    const normalizedNext = composeVideoImageInputs(inputs.firstFrameUrl, inputs.referenceImages);
    const prevRefs = item.videoReferenceImageUrls || [];
    const prevImageUrls = getInputImageUrls(item);
    const nextImageUrls = normalizedNext.inputImages.map((entry) => entry.url);

    const firstFrameChanged = item.videoFirstFrameUrl !== normalizedNext.videoFirstFrameUrl;
    const lastFrameChanged = item.videoLastFrameUrl !== inputs.lastFrameUrl;
    const refsChanged = !areSameStringLists(prevRefs, normalizedNext.videoReferenceImageUrls);
    const inputImagesChanged = !areSameStringLists(prevImageUrls, nextImageUrls);

    return firstFrameChanged || lastFrameChanged || refsChanged || inputImagesChanged;
};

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
    const vChanged = item.inputVideoUrl !== inputs.videoUrl;
    const aChanged = item.inputAudioUrl !== inputs.audioUrl;
    const imageInputsChanged = hasVideoImageInputsChanged(item, inputs);
    const promptChanged = !!seedText && item.prompt !== seedText;

    return vChanged || aChanged || imageInputsChanged || promptChanged;
};

/**
 * Build updated VideoGen item
 */
export const buildUpdatedVideoGen = (
    item: VideoGenItem,
    inputs: VideoGenInputs,
    seedText: string | undefined
): VideoGenItem => {
    const videoImageInputs = composeVideoImageInputs(inputs.firstFrameUrl, inputs.referenceImages);

    return {
        ...item,
        inputVideoUrl: inputs.videoUrl,
        inputAudioUrl: inputs.audioUrl,
        videoFirstFrameUrl: videoImageInputs.videoFirstFrameUrl,
        videoLastFrameUrl: inputs.lastFrameUrl,
        videoReferenceImageUrls: videoImageInputs.videoReferenceImageUrls,
        inputImages: videoImageInputs.inputImages,
        prompt: seedText || item.prompt,
    };
};
