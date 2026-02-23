import { VideoGenItem } from './index';

export type AssetScope = 'public' | 'my';
export type AssetCategory = 'image' | 'video' | 'audio';
export type AssetMediaType = 'image' | 'video' | 'audio';

export interface AssetPayload {
  type: 'image-display' | 'video-display' | 'audio-display';
  mediaType: AssetMediaType;
  url: string;
  thumbnail?: string;
  duration?: number;
  videoQuality?: VideoGenItem['videoQuality'];
}

export interface LibraryAsset {
  id: string;
  scope: AssetScope;
  name: string;
  category: AssetCategory;
  coverUrl: string;
  tags: string[];
  payload: AssetPayload;
  createdAt: string;
  updatedAt: string;
}
