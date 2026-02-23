import { CanvasItem } from '@/types';
import { AssetCategory, AssetPayload, LibraryAsset } from '@/types/assets';

export const ASSET_LIBRARY_STORAGE_KEY = 'storia.assets.my.v1';

export const ASSET_CATEGORY_OPTIONS: Array<{ value: AssetCategory; label: string }> = [
  { value: 'image', label: 'Image' },
  { value: 'video', label: 'Video' },
  { value: 'audio', label: 'Audio' },
];

export type CategoryFilter = 'all' | AssetCategory;

export const CATEGORY_FILTERS: Array<{ key: CategoryFilter; label: string }> = [
  { key: 'all', label: 'All' },
  ...ASSET_CATEGORY_OPTIONS.map(opt => ({ key: opt.value, label: opt.label })),
];

export const CATEGORY_LABEL_MAP = new Map(ASSET_CATEGORY_OPTIONS.map(o => [o.value, o.label]));

const fallbackCover =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b1220"/><stop offset="100%" stop-color="#1f2937"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>'
  );

export const PUBLIC_ASSETS: LibraryAsset[] = [
  {
    id: 'public-1',
    scope: 'public',
    name: 'Adrian Vale - Bold Black Ensemble',
    category: 'image',
    coverUrl: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=80',
    tags: ['portrait', 'fashion', 'dark'],
    payload: {
      type: 'image-display',
      mediaType: 'image',
      url: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=80',
    },
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-02-15T00:00:00.000Z',
  },
  {
    id: 'public-2',
    scope: 'public',
    name: 'Kai Ren - Contemporary Black Suit Style',
    category: 'image',
    coverUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80',
    tags: ['character', 'suit'],
    payload: {
      type: 'image-display',
      mediaType: 'image',
      url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80',
    },
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-02-15T00:00:00.000Z',
  },
  {
    id: 'public-3',
    scope: 'public',
    name: 'Sienna Blake - Sport Luxe',
    category: 'image',
    coverUrl: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80',
    tags: ['style', 'sportswear'],
    payload: {
      type: 'image-display',
      mediaType: 'image',
      url: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80',
      thumbnail: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80',
    },
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-02-15T00:00:00.000Z',
  },
  {
    id: 'public-4',
    scope: 'public',
    name: 'City Timelapse Clip',
    category: 'video',
    coverUrl: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80',
    tags: ['timelapse', 'city', 'video'],
    payload: {
      type: 'video-display',
      mediaType: 'video',
      url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
      thumbnail: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=80',
      duration: 10,
    },
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-02-15T00:00:00.000Z',
  },
  {
    id: 'public-5',
    scope: 'public',
    name: 'Sample Audio',
    category: 'audio',
    coverUrl: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1200&q=80',
    tags: ['audio', 'sample'],
    payload: {
      type: 'audio-display',
      mediaType: 'audio',
      url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
      duration: 3,
    },
    createdAt: '2026-02-15T00:00:00.000Z',
    updatedAt: '2026-02-15T00:00:00.000Z',
  },
];

import { getItemUrl, getItemThumbnail, getItemDuration } from '@/lib/canvas/canvasItemHelpers';

export const inferCoverFromItem = (item: CanvasItem): string => {
  const thumbnail = getItemThumbnail(item);
  if (thumbnail) return thumbnail;
  const url = getItemUrl(item);
  if (url) return url;
  return fallbackCover;
};

export const inferCategoryFromItem = (item: CanvasItem): AssetCategory => {
  if (item.type.startsWith('video')) return 'video';
  if (item.type.startsWith('audio')) return 'audio';
  return 'image';
};

// ...

export const isMediaAssetCandidate = (item: CanvasItem): boolean => {
  const url = getItemUrl(item);
  const hasUrl = typeof url === 'string' && url.length > 0;
  if (!hasUrl) return false;
  return (
    item.type === 'image' ||
    item.type === 'image-gen' ||
    item.type === 'image-display' ||
    item.type === 'image-editor' ||
    item.type === 'video' ||
    item.type === 'video-gen' ||
    item.type === 'video-display' ||
    item.type === 'video-editor' ||
    item.type === 'audio-display'
  );
};

export const extractAssetPayloadFromItem = (item: CanvasItem): AssetPayload => {
  const url = getItemUrl(item) || '';
  const thumbnail = getItemThumbnail(item);
  const duration = getItemDuration(item);
  const videoQuality = 'videoQuality' in item ? item.videoQuality : undefined;

  if (item.type === 'video' || item.type === 'video-gen' || item.type === 'video-display' || item.type === 'video-editor') {
    return {
      type: 'video-display',
      mediaType: 'video',
      url,
      thumbnail,
      duration,
      videoQuality,
    };
  }
  if (item.type === 'audio-display') {
    return {
      type: 'audio-display',
      mediaType: 'audio',
      url,
      thumbnail,
      duration,
    };
  }
  return {
    type: 'image-display',
    mediaType: 'image',
    url,
    thumbnail: thumbnail || url,
  };
};

export const buildAssetFromItem = (
  item: CanvasItem,
  params: { name: string; category: AssetCategory; coverUrl?: string; scope?: 'my' | 'public' }
): LibraryAsset => {
  if (!isMediaAssetCandidate(item)) {
    throw new Error('Only image/video/audio files can be saved as assets');
  }
  const now = new Date().toISOString();
  const name = params.name.trim() || `${item.type} asset`;
  return {
    id: `${params.scope || 'my'}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    scope: params.scope || 'my',
    name,
    category: params.category,
    coverUrl: params.coverUrl || inferCoverFromItem(item),
    tags: [item.type, params.category],
    payload: extractAssetPayloadFromItem(item),
    createdAt: now,
    updatedAt: now,
  };
};

export const parseStoredMyAssets = (raw: string | null): LibraryAsset[] => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((asset): asset is LibraryAsset => {
      return (
        asset &&
        typeof asset.id === 'string' &&
        asset.scope === 'my' &&
        typeof asset.name === 'string' &&
        typeof asset.category === 'string' &&
        typeof asset.coverUrl === 'string' &&
        asset.payload &&
        typeof asset.payload.type === 'string' &&
        typeof asset.payload.url === 'string' &&
        typeof asset.payload.mediaType === 'string'
      );
    });
  } catch {
    return [];
  }
};

export const matchesAsset = (asset: LibraryAsset, categoryFilter: CategoryFilter, query: string): boolean => {
  // Filter matching
  if (categoryFilter !== 'all' && asset.category !== categoryFilter) return false;

  // Query matching
  if (!query) return true;
  const q = query.toLowerCase();
  const haystack = [asset.name, ...asset.tags].join(' ').toLowerCase();
  return haystack.includes(q);
};
