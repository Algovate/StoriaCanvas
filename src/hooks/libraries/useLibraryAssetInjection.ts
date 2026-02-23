import { useCallback } from 'react';
import { CanvasItem } from '@/types';
import { LibraryAsset } from '@/types/assets';
import {
  computeSizeFromNatural,
  IMAGE_UPLOAD_SIZE_CONSTRAINTS,
  loadAudioMetadata,
  loadImageDimensions,
  loadVideoMetadata,
  VIDEO_UPLOAD_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';

interface UseLibraryAssetInjectionParams {
  addItem: (type: LibraryAsset['payload']['type'], extras: Partial<CanvasItem>) => CanvasItem;
  updateItem: (id: string, updates: Partial<CanvasItem>) => void;
  showToast: (message: string, type?: 'error' | 'info') => void;
}

export function useLibraryAssetInjection({
  addItem,
  updateItem,
  showToast,
}: UseLibraryAssetInjectionParams) {
  const handleUseLibraryAsset = useCallback((asset: LibraryAsset) => {
    const created = addItem(asset.payload.type, {
      url: asset.payload.url,
      thumbnail: asset.payload.thumbnail,
      duration: asset.payload.duration,
      videoQuality: asset.payload.videoQuality,
      prompt: asset.name,
      status: 'completed',
      progress: 100,
    });

    if (asset.payload.type === 'image-display' && asset.payload.url) {
      loadImageDimensions(asset.payload.url).then(({ width, height }) => {
        const size = computeSizeFromNatural(width, height, IMAGE_UPLOAD_SIZE_CONSTRAINTS);
        updateItem(created.id, { width: size.width, height: size.height });
      }).catch(() => undefined);
    }

    if (asset.payload.type === 'video-display' && asset.payload.url) {
      loadVideoMetadata(asset.payload.url).then(({ width, height }) => {
        const size = computeSizeFromNatural(width, height, VIDEO_UPLOAD_SIZE_CONSTRAINTS);
        updateItem(created.id, { width: size.width, height: size.height });
      }).catch(() => undefined);
    }

    if (asset.payload.type === 'audio-display' && asset.payload.url) {
      loadAudioMetadata(asset.payload.url).then(({ duration }) => {
        const safeDuration = typeof duration === 'number' && Number.isFinite(duration)
          ? Math.max(1, Math.round(duration))
          : asset.payload.duration;
        if (safeDuration) {
          updateItem(created.id, { duration: safeDuration });
        }
      }).catch(() => undefined);
    }

    showToast(`已添加资产: ${asset.name}`, 'info');
  }, [addItem, updateItem, showToast]);

  return {
    handleUseLibraryAsset,
  };
}
