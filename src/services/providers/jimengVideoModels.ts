import { CONFIG } from '@/config/constants';
import type { VideoAspectRatio } from './types';

export type VideoResolutionOption = '720p' | '1080p';
export type VideoReferenceMode = 'first_last_frame' | 'omni';
type ModelSource = 'upstream' | 'fallback' | 'local-fallback';

export interface JimengVideoModelProfile {
  provider: 'jimeng';
  model: string;
  label: string;
  desc?: string;
  source: ModelSource;
  durations: number[];
  resolutions: VideoResolutionOption[];
  ratios: VideoAspectRatio[];
  referenceModes: VideoReferenceMode[];
  supportsResolutionControl: boolean;
  capabilityKnown: boolean;
}

type ModelsApiPayload = {
  source?: unknown;
  data?: unknown;
};

type ModelsApiItem = {
  id?: unknown;
  model_type?: unknown;
  description?: unknown;
  capabilities?: unknown;
};

const COMMON_RATIOS: VideoAspectRatio[] = ['1:1', '4:3', '3:4', '16:9', '9:16', '21:9'];
const LOCAL_FALLBACK_MODEL_IDS = [
  'jimeng-video-seedance-2.0-fast',
  'jimeng-video-seedance-2.0',
  'jimeng-video-3.5-pro',
  'jimeng-video-3.0',
  'jimeng-video-3.0-fast',
  'jimeng-video-3.0-pro',
  'jimeng-video-sora2',
  'jimeng-video-veo3.1',
  'jimeng-video-veo3',
  'jimeng-video-2.0-pro',
  'jimeng-video-2.0',
] as const;

let cachedProfiles: JimengVideoModelProfile[] | null = null;
let cacheExpireAt = 0;
let inflight: Promise<JimengVideoModelProfile[]> | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

function toTitleCase(input: string) {
  return input
    .split(/[-_]/g)
    .filter(Boolean)
    .map((chunk) => chunk[0]?.toUpperCase() + chunk.slice(1))
    .join(' ');
}

function prettyModelLabel(modelId: string): string {
  const bare = modelId.replace(/^jimeng-video-/, '');
  if (bare.startsWith('seedance-2.0-fast')) return 'Jimeng Seedance 2.0 Fast';
  if (bare.startsWith('seedance-2.0')) return 'Jimeng Seedance 2.0';
  if (bare.startsWith('3.5-pro')) return 'Jimeng Video 3.5 Pro';
  if (bare.startsWith('3.0-fast')) return 'Jimeng Video 3.0 Fast';
  if (bare.startsWith('3.0-pro')) return 'Jimeng Video 3.0 Pro';
  if (bare.startsWith('3.0')) return 'Jimeng Video 3.0';
  if (bare.startsWith('2.0-pro')) return 'Jimeng Video 2.0 Pro';
  if (bare.startsWith('2.0')) return 'Jimeng Video 2.0';
  if (bare.startsWith('veo3.1')) return 'Jimeng Video Veo3.1';
  if (bare.startsWith('veo3')) return 'Jimeng Video Veo3';
  if (bare.startsWith('sora2')) return 'Jimeng Video Sora2';
  return `Jimeng ${toTitleCase(bare)}`;
}

function normalizeResolutions(values: string[]): VideoResolutionOption[] {
  const picked = Array.from(new Set(values))
    .filter((v): v is VideoResolutionOption => v === '720p' || v === '1080p');
  return picked.length > 0 ? picked : ['720p'];
}

function buildHeuristicProfile(modelId: string) {
  const lowerId = modelId.toLowerCase();
  const durations =
    lowerId.includes('veo3.1') || lowerId.includes('veo3')
      ? [8]
      : lowerId.includes('sora2')
        ? [4, 8, 12]
        : lowerId.includes('seedance-2.0')
          ? Array.from({ length: 12 }, (_, i) => i + 4)
          : lowerId.includes('3.5-pro')
            ? [5, 10, 12]
            : [5, 10];

  const resolutions =
    lowerId.includes('3.0') || lowerId.includes('3.0-fast') || lowerId.includes('3.0-pro')
      ? (['720p', '1080p'] as VideoResolutionOption[])
      : (['720p'] as VideoResolutionOption[]);

  const supportsOmni = lowerId.includes('seedance-2.0');
  return {
    durations,
    resolutions,
    ratios: COMMON_RATIOS,
    referenceModes: supportsOmni ? (['first_last_frame', 'omni'] as VideoReferenceMode[]) : (['first_last_frame'] as VideoReferenceMode[]),
    supportsResolutionControl: resolutions.length > 1,
  };
}

function parseCapabilities(capabilities: unknown): string[] {
  if (!Array.isArray(capabilities)) return [];
  return capabilities.filter((item): item is string => typeof item === 'string').map((s) => s.toLowerCase());
}

function mergeCapabilities(modelId: string, capabilities: string[]) {
  const base = buildHeuristicProfile(modelId);
  const capabilityDurations = capabilities
    .map((cap) => cap.match(/(?:^|[^0-9])([0-9]{1,2})s(?:$|[^0-9])/))
    .map((m) => (m ? Number(m[1]) : undefined))
    .filter((v): v is number => typeof v === 'number' && v >= 1 && v <= 30);
  const durationOverrides = Array.from(new Set(capabilityDurations)).sort((a, b) => a - b);

  const resolutionCandidates: string[] = [];
  if (capabilities.some((cap) => cap.includes('1080p'))) resolutionCandidates.push('1080p');
  if (capabilities.some((cap) => cap.includes('720p'))) resolutionCandidates.push('720p');

  const supportsOmni = capabilities.some((cap) => cap.includes('omni'));
  return {
    durations: durationOverrides.length > 0 ? durationOverrides : base.durations,
    resolutions: normalizeResolutions(resolutionCandidates.length > 0 ? resolutionCandidates : base.resolutions),
    ratios: base.ratios,
    referenceModes: supportsOmni ? (['first_last_frame', 'omni'] as VideoReferenceMode[]) : base.referenceModes,
    supportsResolutionControl: base.supportsResolutionControl || resolutionCandidates.length > 1,
    capabilityKnown: capabilities.length > 0,
  };
}

function fromApiModel(item: ModelsApiItem, source: ModelSource): JimengVideoModelProfile | null {
  if (item.model_type !== 'video') return null;
  if (typeof item.id !== 'string' || item.id.length === 0) return null;
  const capabilityTokens = parseCapabilities(item.capabilities);
  const merged = mergeCapabilities(item.id, capabilityTokens);
  return {
    provider: 'jimeng',
    model: item.id,
    label: prettyModelLabel(item.id),
    desc: typeof item.description === 'string' ? item.description : undefined,
    source,
    durations: merged.durations,
    resolutions: merged.resolutions,
    ratios: merged.ratios,
    referenceModes: merged.referenceModes,
    supportsResolutionControl: merged.supportsResolutionControl,
    capabilityKnown: merged.capabilityKnown,
  };
}

function buildLocalFallbackProfiles(): JimengVideoModelProfile[] {
  return LOCAL_FALLBACK_MODEL_IDS.map((modelId) => {
    const merged = mergeCapabilities(modelId, []);
    return {
      provider: 'jimeng',
      model: modelId,
      label: prettyModelLabel(modelId),
      desc: '即梦视频模型（本地回退）',
      source: 'local-fallback',
      durations: merged.durations,
      resolutions: merged.resolutions,
      ratios: merged.ratios,
      referenceModes: merged.referenceModes,
      supportsResolutionControl: merged.supportsResolutionControl,
      capabilityKnown: false,
    };
  });
}

export async function getJimengVideoModelProfiles(force = false): Promise<JimengVideoModelProfile[]> {
  const now = Date.now();
  if (!force && cachedProfiles && now < cacheExpireAt) {
    return cachedProfiles;
  }
  if (!force && inflight) return inflight;

  inflight = (async () => {
    try {
      const response = await fetch(`${CONFIG.JIMENG.PROXY_ENDPOINT}/v1/models`, { method: 'GET' });
      if (!response.ok) {
        throw new Error(`Failed to load Jimeng model catalog: ${response.status}`);
      }
      const payload = (await response.json()) as ModelsApiPayload;
      const source: ModelSource = payload.source === 'upstream' || payload.source === 'fallback' ? payload.source : 'fallback';
      const rows = Array.isArray(payload.data) ? payload.data : [];
      const parsed = rows
        .map((row) => (row && typeof row === 'object' ? fromApiModel(row as ModelsApiItem, source) : null))
        .filter((item): item is JimengVideoModelProfile => Boolean(item));
      const profiles = parsed.length > 0 ? parsed : buildLocalFallbackProfiles();
      cachedProfiles = profiles;
      cacheExpireAt = Date.now() + CACHE_TTL_MS;
      return profiles;
    } catch {
      const profiles = buildLocalFallbackProfiles();
      cachedProfiles = profiles;
      cacheExpireAt = Date.now() + CACHE_TTL_MS;
      return profiles;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

