import { CanvasItem } from '../../types';
import { readFileAsDataURL } from '@/lib/utils/fileReaders';
import {
    computeSizeFromReference,
    IMAGE_UPLOAD_SIZE_CONSTRAINTS,
    loadImageDimensions,
    loadAudioMetadata,
    loadVideoMetadata,
    normalizeDurationSeconds,
    VIDEO_UPLOAD_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';

export const useMediaUploads = (
    item: CanvasItem,
    onUpdateItem?: (id: string, updates: Partial<CanvasItem>) => void
) => {
    const updateCurrentItem = (updates: Partial<CanvasItem>) => {
        onUpdateItem?.(item.id, updates);
    };

    const handleImageUpload = (file: File) => {
        readFileAsDataURL(file).then((imageDataUrl) => {
            if (!imageDataUrl) return;
            const existingUrls = ('imageUrls' in item && Array.isArray(item.imageUrls)) ? item.imageUrls : [];
            const prevUrls = existingUrls.filter((u): u is string => typeof u === 'string' && u.length > 0);
            const nextUrls = Array.from(new Set([...prevUrls, imageDataUrl]));
            const nextIndex = Math.max(0, nextUrls.length - 1);
            loadImageDimensions(imageDataUrl).then(({ width: naturalW, height: naturalH }) => {
                const { width: targetWidth, height: targetHeight } = computeSizeFromReference(
                    naturalW,
                    naturalH,
                    Math.max(item.width, item.height),
                    IMAGE_UPLOAD_SIZE_CONSTRAINTS,
                );
                const currentCollapsed = 'imageCollapsed' in item ? item.imageCollapsed : true;
                updateCurrentItem({
                    url: imageDataUrl,
                    thumbnail: imageDataUrl,
                    imageUrls: nextUrls,
                    imageActiveIndex: nextIndex,
                    imageCollapsed: nextUrls.length > 1 ? (currentCollapsed ?? true) : false,
                    sourceId: undefined,
                    width: targetWidth,
                    height: targetHeight,
                });
            }).catch(() => {
                // Fallback: write image resource at least if metadata read fails
                updateCurrentItem({
                    url: imageDataUrl,
                    thumbnail: imageDataUrl,
                    imageUrls: nextUrls,
                    imageActiveIndex: nextIndex,
                    imageCollapsed: nextUrls.length > 1 ? (('imageCollapsed' in item ? item.imageCollapsed : undefined) ?? true) : false,
                    sourceId: undefined,
                });
            });
        }).catch(() => undefined);
    };

    const handleVideoUpload = (file: File) => {
        readFileAsDataURL(file).then((videoDataUrl) => {
            if (!videoDataUrl) return;

            loadVideoMetadata(videoDataUrl).then(({ width: naturalW, height: naturalH, duration }) => {
                const { width: targetWidth, height: targetHeight } = computeSizeFromReference(
                    naturalW,
                    naturalH,
                    Math.max(item.width, item.height),
                    VIDEO_UPLOAD_SIZE_CONSTRAINTS,
                );
                const safeDuration = normalizeDurationSeconds(duration, ('duration' in item ? item.duration : undefined) || 5);
                updateCurrentItem({
                    url: videoDataUrl,
                    thumbnail: undefined,
                    sourceId: undefined,
                    duration: safeDuration,
                    width: targetWidth,
                    height: targetHeight,
                });
            }).catch(() => {
                updateCurrentItem({
                    url: videoDataUrl,
                    thumbnail: undefined,
                    sourceId: undefined,
                });
            });
        }).catch(() => undefined);
    };

    const handleAudioUpload = (file: File) => {
        const audioUrl = URL.createObjectURL(file);
        loadAudioMetadata(audioUrl).then(({ duration }) => {
            updateCurrentItem({
                url: audioUrl,
                thumbnail: undefined,
                sourceId: undefined,
                duration: normalizeDurationSeconds(duration, ('duration' in item ? item.duration : undefined) || 5),
                prompt: file.name,
            });
        }).catch(() => {
            updateCurrentItem({
                url: audioUrl,
                thumbnail: undefined,
                sourceId: undefined,
                prompt: file.name,
            });
        });
    };

    return {
        handleImageUpload,
        handleVideoUpload,
        handleAudioUpload,
    };
};
