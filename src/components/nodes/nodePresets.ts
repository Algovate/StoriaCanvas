export const CREATIVE_PROMPTS = [
  '太空中的宇航员',
  '城市延时摄影',
  '海底世界',
  '风暴云团',
];

// ---------------------------------------------------------------------------
// Provider / Model types
// ---------------------------------------------------------------------------

/** Which backend service handles the generation */
export type ModelProvider = 'jimeng' | 'volcengine';

/** Serializable reference to a specific model on a specific provider */
export interface ModelRef {
  provider: ModelProvider;
  model: string;
}

/** A selectable model option shown in the UI */
export interface ModelOption extends ModelRef {
  label: string;
  desc?: string;
}

// ---------------------------------------------------------------------------
// Image model options
// ---------------------------------------------------------------------------

export const IMAGE_MODEL_OPTIONS: ModelOption[] = [
  { provider: 'jimeng', model: '图片 4.5', label: '图片 4.5' },
  { provider: 'jimeng', model: '图片 4.1', label: '图片 4.1' },
  { provider: 'jimeng', model: '图片 4.0', label: '图片 4.0' },
  { provider: 'jimeng', model: '图片 3.1', label: '图片 3.1' },
  { provider: 'jimeng', model: '图片 3.0', label: '图片 3.0' },
  { provider: 'volcengine', model: 'doubao-seedream-4-5-251128', label: 'Seedream 4.5' },
];

export const DEFAULT_IMAGE_MODEL: ModelOption = { provider: 'jimeng', model: '图片 4.1', label: '图片 4.1' };

// ---------------------------------------------------------------------------
// Video model options
// ---------------------------------------------------------------------------

export const VIDEO_MODEL_OPTIONS: ModelOption[] = [
  { provider: 'jimeng', model: 'seedance_2.0', label: 'Seedance 2.0' },
  { provider: 'jimeng', model: 'seedance_2.0_fast', label: 'Seedance 2.0 Fast' },
  { provider: 'jimeng', model: 'seedance_1.5_pro', label: 'Seedance 1.5 Pro' },
];

export const DEFAULT_VIDEO_MODEL: ModelOption = { provider: 'jimeng', model: 'seedance_2.0', label: 'Seedance 2.0' };

// ---------------------------------------------------------------------------
// Legacy string types (deprecated – kept for gradual migration only)
// ---------------------------------------------------------------------------

/** @deprecated Use ModelRef instead */
export type ImageGenModel = '图片 4.5' | '图片 4.1' | '图片 4.0' | '图片 3.1' | '图片 3.0';
/** @deprecated Use ModelRef instead */
export type VideoGenModel = 'seedance-2.0' | 'seedance-2.0-fast' | 'seedance-1.5-pro';

export type VideoGenQuality = '480p' | '720p' | '1080p';
export type AspectFitAxis = 'auto' | 'x' | 'y';

export const MODEL_PROVIDER_CATEGORIES = [
  { id: 'jimeng', label: '即梦' },
  { id: 'volcengine', label: '火山' }
];

export type BatchCount = 1 | 2 | 3 | 4;
export type ImageSizeMode = 'auto-2k' | '1:1' | '9:16' | '16:9' | '3:4' | '4:3' | '3:2' | '2:3' | '5:4' | '4:5' | '21:9';
export const IMAGE_SIZE_OPTIONS = ['auto-2k', '1:1', '9:16', '16:9', '3:4', '4:3', '3:2', '2:3', '5:4', '4:5', '21:9'] as const;

export const ASPECT_RATIOS = [
  { label: '1:1', value: '1:1' },
  { label: '9:16', value: '9:16' },
  { label: '16:9', value: '16:9' },
  { label: '3:4', value: '3:4' },
  { label: '4:3', value: '4:3' },
  { label: '3:2', value: '3:2' },
  { label: '2:3', value: '2:3' },
  { label: '5:4', value: '5:4' },
  { label: '4:5', value: '4:5' },
  { label: '21:9', value: '21:9' },
] as const;
export const BATCH_COUNT_OPTIONS = [1, 2, 3, 4] as const;
export const VIDEO_QUALITY_OPTIONS = ['480p', '720p', '1080p'] as const;
export const VIDEO_DURATION_OPTIONS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

// 这里的尺寸必须满足 >= 3,686,400 像素的要求 (约等于 1920x1920)
export const IMAGE_SIZE_MAP: Record<ImageSizeMode, { width: number; height: number }> = {
  'auto-2k': { width: 2048, height: 2048 },
  '1:1': { width: 2048, height: 2048 },    // 4,194,304
  '9:16': { width: 1472, height: 2624 },   // 3,862,528 (Unchanged, > 3.68M)
  '16:9': { width: 2624, height: 1472 },   // 3,862,528
  '3:4': { width: 1728, height: 2304 },    // 3,981,312
  '4:3': { width: 2304, height: 1728 },    // 3,981,312
  '3:2': { width: 2368, height: 1584 },    // 3,750,912
  '2:3': { width: 1584, height: 2368 },    // 3,750,912
  '5:4': { width: 2160, height: 1728 },    // 3,732,480
  '4:5': { width: 1728, height: 2160 },    // 3,732,480
  '21:9': { width: 2944, height: 1264 },   // 3,721,216
};

type UnknownRecord = Record<string, unknown>;

const asRecord = (v: unknown): UnknownRecord | undefined =>
  typeof v === 'object' && v !== null ? (v as UnknownRecord) : undefined;

const asArray = (v: unknown): unknown[] | undefined => Array.isArray(v) ? v : undefined;

const asString = (v: unknown): string | undefined => typeof v === 'string' ? v : undefined;

const collectUrlsFromObjects = (
  entries: unknown[] | undefined,
  push: (url?: string) => void,
  fields: Array<'url' | 'image'> = ['url', 'image'],
) => {
  if (!entries) return;
  entries.forEach((entry) => {
    const obj = asRecord(entry);
    if (!obj) return;
    fields.forEach((field) => push(asString(obj[field])));
  });
};

export function extractImageUrlsFromResponse(result: unknown): string[] {
  const root = asRecord(result);
  if (!root) return [];
  const urls: string[] = [];
  const push = (url?: string) => {
    if (!url) return;
    urls.push(url);
  };

  const dataArr = asArray(root.data);
  if (dataArr) {
    dataArr.forEach((entry) => {
      const obj = asRecord(entry);
      if (!obj) return;
      push(asString(obj?.url));
      const b64 = asString(obj?.b64_json);
      if (b64) push(`data:image/png;base64,${b64}`);
    });
  }

  const resultObj = asRecord(root.result);
  const resultImages = resultObj ? asArray(resultObj.images) : undefined;
  collectUrlsFromObjects(resultImages, push);

  const resultArr = asArray(root.result);
  collectUrlsFromObjects(resultArr, push);

  const urlsArray = asArray((root as Record<string, unknown>).image_urls);
  if (urlsArray) {
    urlsArray.forEach((entry) => push(asString(entry)));
  }

  push(asString(root.image));

  return Array.from(new Set(urls.filter(Boolean)));
}

export function extractImageUrlFromResponse(result: unknown): string | undefined {
  return extractImageUrlsFromResponse(result)[0];
}
