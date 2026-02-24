import { CanvasItem, ImageGenItem } from '@/types';
import { getItemUrl, getItemThumbnail, getItemContent, getItemPrompt } from './canvasItemHelpers';

export const getNodeMediaUrl = (node?: CanvasItem | null): string | undefined =>
  node ? (getItemUrl(node) || getItemThumbnail(node)) : undefined;

const getNodeImageList = (node: CanvasItem): string[] => {
  const imageUrls = ('imageUrls' in node && Array.isArray(node.imageUrls)) ? node.imageUrls : [];
  const listed = imageUrls.filter((u): u is string => typeof u === 'string' && u.length > 0);
  if (listed.length > 0) return listed;
  const single = getNodeMediaUrl(node);
  return single ? [single] : [];
};

const getNodeTextSeed = (node: CanvasItem): string | undefined => {
  const content = getItemContent(node)?.trim();
  if (content) return content;
  const prompt = getItemPrompt(node)?.trim();
  if (prompt) return prompt;
  return undefined;
};

export const syncTargetFromSource = (
  target: CanvasItem,
  source: CanvasItem,
  _targetPort: string = 'input'
): CanvasItem => {
  const sourceMedia = getNodeMediaUrl(source);
  const nextThumbnail = getItemThumbnail(source) || getItemUrl(source) || sourceMedia;
  const sourcePrompt = getItemPrompt(source);
  const targetPrompt = getItemPrompt(target);

  if (target.type === 'video-gen') {
    return {
      ...target,
      sourceId: source.id,
      prompt: sourcePrompt || targetPrompt,
    };
  }

  if (target.type === 'image-gen') {
    const textSeed = getNodeTextSeed(source);
    const updates: Partial<ImageGenItem> = {
      sourceId: source.id,
    };

    if (sourceMedia) {
      updates.inputImages = [{ id: source.id, url: sourceMedia }];
      updates.thumbnail = nextThumbnail;
    }

    if (textSeed) {
      updates.prompt = textSeed;
    }

    return {
      ...target,
      ...updates,
    };
  }

  if (target.type === 'text-gen') {
    const seed = getNodeTextSeed(source);
    // Added: Sync images to text-gen
    const updates: any = {
      sourceId: source.id,
      prompt: seed || targetPrompt,
    };
    if (source.type === 'text-gen' && source.content) {
      updates.content = source.content;
    }

    if (sourceMedia) {
      // Check if source is video-related
      const isVideo = source.type === 'video-gen' || source.type === 'video-display' || source.type === 'video-editor' || source.type === 'video';

      if (isVideo) {
        updates.inputVideoUrl = sourceMedia;
        // Clear image inputs if video is present? Or allow both? 
        // For now, let's allow both but UI might prioritize one.
      } else {
        updates.inputImages = [{ id: source.id, url: sourceMedia }];
        // Also populate inputImages list if available on source or just single
        const sourceImages = getNodeImageList(source);
        if (sourceImages.length > 0) {
          updates.inputImages = sourceImages.map((url, i) => ({ id: `${source.id}-${i}`, url }));
        }
      }
    }

    return {
      ...target,
      ...updates,
    };
  }

  if (target.type === 'storyboard') {
    const seed = getNodeTextSeed(source);
    const nextShots = (target.storyboardShots && target.storyboardShots.length > 0
      ? target.storyboardShots
      : [{
        id: 'shot-1',
        shotNumber: 1,
        visualDescription: '',
        contentDescription: '',
        startSeconds: 0,
        durationSeconds: 5,
        sceneLabel: 'Scene 1',
      }]).map((shot, index) => {
        if (index !== 0) return shot;
        return {
          ...shot,
          visualDescription: seed || shot.visualDescription,
          contentDescription: seed || shot.contentDescription,
          firstFrameImage: shot.firstFrameImage || sourceMedia,
        };
      });
    return {
      ...target,
      sourceId: source.id,
      storyboardShots: nextShots,
    };
  }

  if (
    target.type === 'image-display' ||
    target.type === 'image-editor' ||
    target.type === 'video-display' ||
    target.type === 'video-editor' ||
    target.type === 'audio-display'
  ) {
    if (!sourceMedia) return target;
    const sourceImages = getNodeImageList(source);
    // DisplayItem has prompt in my def.
    return {
      ...target,
      sourceId: source.id,
      url: sourceMedia,
      thumbnail: nextThumbnail,
      ...((target.type === 'image-display' || target.type === 'image-editor')
        ? {
          imageUrls: sourceImages.length > 0 ? sourceImages : undefined,
          imageActiveIndex: sourceImages.length > 0 ? Math.max(0, sourceImages.length - 1) : undefined,
        }
        : {}),
      prompt: sourcePrompt || targetPrompt,
    };
  }

  return target;
};

export const deriveInputImages = (
  targetNodeId: string,
  items: CanvasItem[],
  connections: { sourceId: string; targetId: string; targetPort?: string }[]
): Array<{ id: string; url: string }> => {
  return connections
    .filter(c => c.targetId === targetNodeId && c.targetPort === 'input')
    .map(c => {
      const source = items.find(i => i.id === c.sourceId);
      return source ? { id: source.id, url: getItemUrl(source) || getItemThumbnail(source) || '' } : null;
    })
    .filter((x): x is { id: string; url: string } => !!x && !!x.url);
};
