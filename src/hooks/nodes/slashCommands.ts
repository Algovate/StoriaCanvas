import React from 'react';
import { ModelOption, VideoGenQuality, VideoGenRatio, VIDEO_MODEL_OPTIONS, VIDEO_RATIO_OPTIONS, VIDEO_DURATION_OPTIONS, VIDEO_QUALITY_OPTIONS } from '@/components/nodes/nodePresets';

export interface SlashCommand {
  id: string;
  label: string;
  description?: string;
  icon?: string; // or a component
  action?: (context: any) => void;
  children?: SlashCommand[];
}

export const BASE_SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'model',
    label: 'Model / 模型',
    description: 'Switch generation model',
    children: VIDEO_MODEL_OPTIONS.map(opt => ({
      id: `model-${opt.provider}-${opt.model}`,
      label: opt.label,
      description: opt.desc,
      action: (ctx) => ctx.onModelChange?.(opt),
    })),
  },
  {
    id: 'ratio',
    label: 'Ratio / 比例',
    description: 'Set aspect ratio',
    children: VIDEO_RATIO_OPTIONS.map(r => ({
      id: `ratio-${r}`,
      label: r,
      action: (ctx) => ctx.onRatioChange?.(r as VideoGenRatio),
    })),
  },
  {
    id: 'duration',
    label: 'Duration / 时长',
    description: 'Set video duration',
    children: VIDEO_DURATION_OPTIONS.map(d => ({
      id: `duration-${d}`,
      label: `${d}s`,
      action: (ctx) => ctx.onDurationChange?.(d),
    })),
  },
  {
    id: 'quality',
    label: 'Quality / 分辨率',
    description: 'Set video quality',
    children: VIDEO_QUALITY_OPTIONS.map(q => ({
      id: `quality-${q}`,
      label: q,
      action: (ctx) => ctx.onQualityChange?.(q as VideoGenQuality),
    })),
  },
  {
    id: 'optimize',
    label: 'Optimize / 优化提示词',
    description: 'Enhance your prompt using AI',
    action: (ctx) => ctx.onOptimize?.(),
  },
  {
    id: 'generate',
    label: 'Generate / 开始生成',
    description: 'Start generation process',
    action: (ctx) => ctx.onGenerate?.(),
  },
];
