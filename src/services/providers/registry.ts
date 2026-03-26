import type { ImageProvider, VideoProvider, ModelProvider } from './types';
import { VolcengineImageProvider, VolcengineVideoProvider } from './volcengine';
import { SurtoaVideoProvider } from './surtoa';

const imageProviders: Record<string, ImageProvider> = {
  volcengine: new VolcengineImageProvider(),
};

const videoProviders: Record<string, VideoProvider> = {
  volcengine: new VolcengineVideoProvider(),
  surtoa: new SurtoaVideoProvider(),
};

export function getImageProvider(providerId: ModelProvider = 'volcengine'): ImageProvider {
  return imageProviders[providerId] || imageProviders.volcengine;
}

export function getVideoProvider(providerId: ModelProvider = 'volcengine'): VideoProvider {
  return videoProviders[providerId] || videoProviders.volcengine;
}

export function registerVideoProvider(id: string, provider: VideoProvider) {
  videoProviders[id] = provider;
}
