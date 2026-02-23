import { useCallback } from 'react';
import { ChangeEvent } from 'react';
import { CanvasItem } from '@/types';
import { readFileAsDataURL } from '@/lib/utils/fileReaders';
import {
  computeSizeFromNatural,
  IMAGE_UPLOAD_SIZE_CONSTRAINTS,
  loadAudioMetadata,
  loadImageDimensions,
  loadVideoMetadata,
  VIDEO_UPLOAD_SIZE_CONSTRAINTS,
} from '@/lib/canvas/mediaSizing';

interface UseMediaUploadToCanvasParams {
  addItem: (type: 'image-display' | 'video-display' | 'audio-display') => CanvasItem;
  updateItem: (id: string, updates: Partial<CanvasItem>) => void;
  showToast: (message: string, type?: 'error' | 'info') => void;
}

export function useMediaUploadToCanvas({
  addItem,
  updateItem,
  showToast,
}: UseMediaUploadToCanvasParams) {
  const applyUploadedVideoNode = useCallback((
    nodeId: string,
    videoUrl: string,
    size?: { width: number; height: number },
  ) => {
    updateItem(nodeId, {
      url: videoUrl,
      thumbnail: '',
      prompt: '',
      status: 'completed',
      progress: 100,
      ...(size ? { width: size.width, height: size.height } : {}),
    });
  }, [updateItem]);

  const applyUploadedImageNode = useCallback((
    nodeId: string,
    imageUrl: string,
    size?: { width: number; height: number },
  ) => {
    updateItem(nodeId, {
      url: imageUrl,
      thumbnail: imageUrl,
      imageUrls: [imageUrl],
      imageActiveIndex: 0,
      imageCollapsed: true,
      prompt: '',
      status: 'completed',
      progress: 100,
      ...(size ? { width: size.width, height: size.height } : {}),
    });
  }, [updateItem]);

  const applyUploadedAudioNode = useCallback((
    nodeId: string,
    audioUrl: string,
    duration?: number,
    prompt?: string,
  ) => {
    updateItem(nodeId, {
      url: audioUrl,
      thumbnail: undefined,
      prompt: prompt || '',
      duration,
      status: 'completed',
      progress: 100,
    });
  }, [updateItem]);

  const handleUploadMediaFile = useCallback(async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.type.startsWith('video/')) {
      const created = addItem('video-display');
      const videoUrl = URL.createObjectURL(file);
      loadVideoMetadata(videoUrl).then(({ width: naturalW, height: naturalH }) => {
        const { width: targetWidth, height: targetHeight } = computeSizeFromNatural(
          naturalW,
          naturalH,
          VIDEO_UPLOAD_SIZE_CONSTRAINTS,
        );
        applyUploadedVideoNode(created.id, videoUrl, { width: targetWidth, height: targetHeight });
      }).catch(() => {
        applyUploadedVideoNode(created.id, videoUrl);
      });
      showToast('已创建视频节点', 'info');
      return;
    }

    if (file.type.startsWith('audio/')) {
      const created = addItem('audio-display');
      const audioUrl = URL.createObjectURL(file);
      loadAudioMetadata(audioUrl).then(({ duration }) => {
        const safeDuration = typeof duration === 'number' && Number.isFinite(duration)
          ? Math.max(1, Math.round(duration))
          : undefined;
        applyUploadedAudioNode(created.id, audioUrl, safeDuration, file.name);
      }).catch(() => {
        applyUploadedAudioNode(created.id, audioUrl, undefined, file.name);
      });
      showToast('已创建音频节点', 'info');
      return;
    }

    if (file.type.startsWith('image/')) {
      let imageDataUrl = '';
      try {
        imageDataUrl = await readFileAsDataURL(file);
      } catch {
        imageDataUrl = '';
      }
      if (!imageDataUrl) {
        showToast('图片读取失败', 'error');
        return;
      }

      const created = addItem('image-display');
      loadImageDimensions(imageDataUrl).then(({ width: naturalW, height: naturalH }) => {
        const { width: targetWidth, height: targetHeight } = computeSizeFromNatural(
          naturalW,
          naturalH,
          IMAGE_UPLOAD_SIZE_CONSTRAINTS,
        );
        applyUploadedImageNode(created.id, imageDataUrl, { width: targetWidth, height: targetHeight });
      }).catch(() => {
        applyUploadedImageNode(created.id, imageDataUrl);
      });
      showToast('已创建图片节点', 'info');
      return;
    }

    showToast('仅支持图片、视频或音频文件', 'error');
  }, [addItem, applyUploadedAudioNode, applyUploadedImageNode, applyUploadedVideoNode, showToast]);

  return {
    handleUploadMediaFile,
  };
}
