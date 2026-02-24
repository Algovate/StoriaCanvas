import { JimengImageProvider, JimengVideoProvider } from './jimeng';
import type { ImageProvider, ModelProvider, VideoProvider } from './types';
import { VolcengineImageProvider, VolcengineVideoProvider } from './volcengine';

const imageProviders: Record<ModelProvider, ImageProvider> = {
  volcengine: new VolcengineImageProvider(),
  jimeng: new JimengImageProvider(),
};

const videoProviders: Record<ModelProvider, VideoProvider> = {
  volcengine: new VolcengineVideoProvider(),
  jimeng: new JimengVideoProvider(),
};

export const DEFAULT_MODEL_PROVIDER: ModelProvider = 'volcengine';

export function resolveModelProvider(provider?: ModelProvider): ModelProvider {
  return provider ?? DEFAULT_MODEL_PROVIDER;
}

export function getImageProvider(provider?: ModelProvider): ImageProvider {
  return imageProviders[resolveModelProvider(provider)];
}

export function getVideoProvider(provider?: ModelProvider): VideoProvider {
  return videoProviders[resolveModelProvider(provider)];
}
