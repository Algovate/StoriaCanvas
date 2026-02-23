export interface MediaDimensions {
  width: number;
  height: number;
}

export interface VideoMetadata extends MediaDimensions {
  duration?: number;
}

export interface AudioMetadata {
  duration?: number;
}

interface SizeConstraints {
  minLong: number;
  maxLong: number;
  minWidth: number;
  minHeight: number;
}

export const IMAGE_UPLOAD_SIZE_CONSTRAINTS: SizeConstraints = {
  minLong: 220,
  maxLong: 900,
  minWidth: 180,
  minHeight: 120,
};

export const VIDEO_UPLOAD_SIZE_CONSTRAINTS: SizeConstraints = {
  minLong: 240,
  maxLong: 900,
  minWidth: 220,
  minHeight: 140,
};

export const IMAGE_GENERATE_SIZE_CONSTRAINTS: SizeConstraints = {
  minLong: 260,
  maxLong: 920,
  minWidth: 220,
  minHeight: 160,
};

export const VIDEO_GENERATE_SIZE_CONSTRAINTS: SizeConstraints = {
  minLong: 260,
  maxLong: 920,
  minWidth: 220,
  minHeight: 160,
};

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const normalize = (width: number, height: number): MediaDimensions => ({
  width: Math.max(1, width),
  height: Math.max(1, height),
});

const computeSizeByLongEdge = (
  width: number,
  height: number,
  longEdge: number,
  constraints: SizeConstraints,
): MediaDimensions => {
  const normalized = normalize(width, height);
  const naturalLong = Math.max(normalized.width, normalized.height);
  const safeLongEdge = Math.max(1, longEdge);
  const scale = safeLongEdge / naturalLong;
  return {
    width: Math.max(constraints.minWidth, Math.round(normalized.width * scale)),
    height: Math.max(constraints.minHeight, Math.round(normalized.height * scale)),
  };
};

export const computeSizeFromReference = (
  width: number,
  height: number,
  referenceLong: number,
  constraints: SizeConstraints,
): MediaDimensions => {
  const targetLong = clamp(referenceLong, constraints.minLong, constraints.maxLong);
  return computeSizeByLongEdge(width, height, targetLong, constraints);
};

export const computeSizeFromNatural = (
  width: number,
  height: number,
  constraints: SizeConstraints,
): MediaDimensions => {
  const normalized = normalize(width, height);
  const naturalLong = Math.max(normalized.width, normalized.height);
  const targetLong = clamp(naturalLong, constraints.minLong, constraints.maxLong);
  return computeSizeByLongEdge(width, height, targetLong, constraints);
};

export const loadImageDimensions = (src: string): Promise<MediaDimensions> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(normalize(img.naturalWidth || 1, img.naturalHeight || 1));
    img.onerror = () => reject(new Error('image metadata load failed'));
    img.src = src;
  });

export const loadVideoMetadata = (src: string): Promise<VideoMetadata> =>
  new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const width = Math.max(1, video.videoWidth || 1);
      const height = Math.max(1, video.videoHeight || 1);
      const duration = Number.isFinite(video.duration) ? Number(video.duration) : undefined;
      resolve({ width, height, duration });
    };
    video.onerror = () => reject(new Error('video metadata load failed'));
    video.src = src;
  });

export const loadAudioMetadata = (src: string): Promise<AudioMetadata> =>
  new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? Number(audio.duration) : undefined;
      resolve({ duration });
    };
    audio.onerror = () => reject(new Error('audio metadata load failed'));
    audio.src = src;
  });

export const normalizeDurationSeconds = (duration: unknown, fallback: number): number => {
  const d = typeof duration === 'number' && Number.isFinite(duration) ? duration : fallback;
  return Math.max(1, Math.round(d));
};
