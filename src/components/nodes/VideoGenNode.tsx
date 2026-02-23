import React, { useEffect, useRef, useState } from 'react';
import './VideoGenNode.css';
import { useFloatingComposerPlacement } from '@/hooks/generation/useFloatingComposerPlacement';
import { ReferenceImageList } from './ReferenceImageList';
import { CREATIVE_PROMPTS, VIDEO_DURATION_OPTIONS, VIDEO_MODEL_OPTIONS, VIDEO_QUALITY_OPTIONS, VideoGenQuality, ModelOption, DEFAULT_VIDEO_MODEL, MODEL_PROVIDER_CATEGORIES } from './nodePresets';
import { optimizeVideoPrompt } from '@/lib/utils/promptOptimizer';
import { GenerationProgressOverlay } from './GenerationProgressOverlay';
import { NodeDropdown } from './NodeDropdown';
import './NodeDropdown.css';

export type VideoReferenceType = 'omni' | 'first_last_frame' | 'smart_multi_frame' | 'subject';

export interface VideoGenerateEvent {
  prompt: string;
  duration: number;
  quality: VideoGenQuality;
  /** The selected model option (provider + model + label) */
  modelOption: ModelOption;
  referenceType?: VideoReferenceType;
}

import { GenerationStatus } from '../../types';

interface VideoGenNodeProps {
  id: string;
  isSelected?: boolean;
  selectedCount?: number;
  label?: string;
  prompt?: string;
  status?: GenerationStatus;
  progress?: number;
  generatedVideoUrl?: string;
  duration?: number;
  quality?: VideoGenQuality;
  mode?: 'text-to-video' | 'image-to-video';
  inputImages?: Array<{ id: string; url: string }>;
  inputVideoUrl?: string; // New input
  inputAudioUrl?: string; // New input
  onPromptChange: (prompt: string) => void;
  onDurationChange: (duration: number) => void;
  onQualityChange: (quality: VideoGenQuality) => void;
  onGenerate: (event: VideoGenerateEvent) => void;
  onOpenSettings?: () => void;
  onSplitToDisplay?: () => void;
}

export const VideoGenNode: React.FC<VideoGenNodeProps> = ({
  id: _id,
  isSelected = false,
  selectedCount = 0,
  label,
  prompt = '',
  status = 'idle',
  progress = 0,
  generatedVideoUrl,
  duration = 5,
  quality = '720p',
  mode = 'text-to-video',
  inputImages = [],
  inputVideoUrl,
  inputAudioUrl,
  onPromptChange,
  onDurationChange,
  onQualityChange,
  onGenerate,
  onOpenSettings,
  onSplitToDisplay,
}) => {
  const [localPrompt, setLocalPrompt] = useState(prompt);
  const [localDuration, setLocalDuration] = useState(duration);
  const [localQuality, setLocalQuality] = useState<VideoGenQuality>(quality);
  const [localModel, setLocalModel] = useState<ModelOption>(DEFAULT_VIDEO_MODEL as ModelOption);
  const [localRefType, setLocalRefType] = useState<VideoReferenceType>('first_last_frame');
  const [openMenu, setOpenMenu] = useState<'model' | 'reftype' | 'duration' | 'quality' | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);
  const isGenerating = status === 'generating';
  const showComposer = isSelected && selectedCount === 1;

  const hasInputImages = inputImages.length > 0;
  const isImageToVideo = mode === 'image-to-video' || hasInputImages;
  const canGenerate = localPrompt.trim() && (!isImageToVideo || hasInputImages);

  useEffect(() => { setLocalPrompt(prompt); }, [prompt]);
  useEffect(() => { setLocalDuration(duration); }, [duration]);
  useEffect(() => { setLocalQuality(quality); }, [quality]);

  const { placement: composerPlacement, nodeRef, composerRef } = useFloatingComposerPlacement({
    isActive: showComposer,
    deps: [showAdvanced, localPrompt, isGenerating, localDuration],
  });

  const handleGenerate = () => {
    if (canGenerate) {
      onGenerate({
        prompt: localPrompt.trim(),
        duration: localDuration,
        quality: localQuality,
        modelOption: localModel,
        referenceType: isImageToVideo ? localRefType : undefined,
      });
    }
  };

  const handleOptimizePrompt = async () => {
    const trimmed = localPrompt.trim();
    if (!trimmed || isOptimizingPrompt) return;

    setIsOptimizingPrompt(true);
    try {
      const optimized = optimizeVideoPrompt(trimmed);
      setLocalPrompt(optimized);
      onPromptChange(optimized);
    } finally {
      setIsOptimizingPrompt(false);
    }
  };

  const preventNativeDrag = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
  };

  return (
    <div className={`video-gen-node ${isImageToVideo ? 'has-inputs' : ''}`} ref={nodeRef}>
      <div className="video-gen-preview-title">{label || 'Video'}</div>
      <div className={`video-gen-preview-frame gen-progress-host ${isGenerating ? 'is-generating' : ''}`}>
        {generatedVideoUrl ? (
          <video
            src={generatedVideoUrl}
            className="video-gen-preview-media"
            controls
            preload="metadata"
            draggable={false}
            onDragStart={preventNativeDrag}
          />
        ) : (
          <div className="video-gen-preview-empty" />
        )}

        {/* Input Images Overlay removed to avoid duplication with composer */}

        {isGenerating && (
          <GenerationProgressOverlay progress={progress} label="Generating Video" />
        )}
      </div>

      {showComposer && (
        <div
          ref={composerRef}
          className={`video-gen-composer video-gen-composer-floating ${composerPlacement === 'above' ? 'above' : 'below'}`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="video-gen-toolbar-row">
            {/* Toolbar reserved for future actions */}
          </div>

          <div className="video-gen-prompt-wrap">
            <textarea
              className="video-gen-prompt"
              placeholder={isImageToVideo ? '描述你希望图片如何动起来...' : '描述你想要生成的视频场景...'}
              value={localPrompt}
              onChange={(e) => setLocalPrompt(e.target.value)}
              onBlur={() => onPromptChange(localPrompt)}
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className={`video-gen-prompt-opt-btn ${isOptimizingPrompt ? 'loading' : ''}`}
              title="Prompt Optimizer"
              onClick={(e) => {
                e.stopPropagation();
                void handleOptimizePrompt();
              }}
              disabled={!localPrompt.trim() || isOptimizingPrompt || isGenerating}
            >
              {isOptimizingPrompt ? (
                <svg className="spin" width="16" height="16" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.25" />
                  <path d="M8 2A6 6 0 0 1 14 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
                  <path d="M9 2L10.6 6.4L15 8L10.6 9.6L9 14L7.4 9.6L3 8L7.4 6.4L9 2Z" fill="currentColor" />
                </svg>
              )}
            </button>
          </div>

          {/* Input hint removed as we now show thumbnails in toolbar */}

          <div className="video-gen-controls-row">

            {/* Model */}
            <NodeDropdown
              chipClassName="video-gen-chip"
              itemClassName="video-gen-model-item"
              icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2.5C6.1 2.5 4.5 4.1 4.5 6C4.5 8.2 6.2 9.2 8 11.5C9.8 9.2 11.5 8.2 11.5 6C11.5 4.1 9.9 2.5 8 2.5Z" stroke="currentColor" strokeWidth="1.3" /></svg>}
              value={localModel.model}
              label={localModel.label}
              categories={MODEL_PROVIDER_CATEGORIES}
              options={VIDEO_MODEL_OPTIONS.map(opt => ({ value: opt.model, label: opt.label, categoryId: opt.provider }))}
              onChange={v => {
                const found = VIDEO_MODEL_OPTIONS.find(o => o.model === v);
                if (found) setLocalModel(found);
              }}
              title="模型"
              isOpen={openMenu === 'model'}
              onToggle={() => setOpenMenu(openMenu === 'model' ? null : 'model')}
              onClose={() => setOpenMenu(null)}
            />

            {/* Reference type — I2V only */}
            {isImageToVideo && (
              <NodeDropdown
                chipClassName="video-gen-chip"
                itemClassName="video-gen-model-item"
                icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3" /><rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.3" /><path d="M11.5 9.5V14M9 11.5H14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>}
                value={localRefType}
                options={[
                  { value: 'first_last_frame', label: '首尾帧', desc: '首帧/尾帧绑定' },
                  { value: 'omni', label: 'Omni', desc: '通用参考' },
                  { value: 'smart_multi_frame', label: '多参考', desc: '多角色/多场景' },
                  { value: 'subject', label: '主体绑', desc: '单主体外观' },
                ]}
                onChange={v => setLocalRefType(v as VideoReferenceType)}
                title="参考模式"
                isOpen={openMenu === 'reftype'}
                onToggle={() => setOpenMenu(openMenu === 'reftype' ? null : 'reftype')}
                onClose={() => setOpenMenu(null)}
              />
            )}

            {/* Duration */}
            <NodeDropdown
              chipClassName="video-gen-chip"
              itemClassName="video-gen-model-item"
              icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.3" /><path d="M8 5V8L10 9.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>}
              value={localDuration}
              label={`${localDuration}s`}
              options={VIDEO_DURATION_OPTIONS.map(v => ({ value: v, label: `${v}s` }))}
              onChange={v => { setLocalDuration(Number(v)); onDurationChange(Number(v)); }}
              title="时长"
              isOpen={openMenu === 'duration'}
              onToggle={() => setOpenMenu(openMenu === 'duration' ? null : 'duration')}
              onClose={() => setOpenMenu(null)}
            />

            {/* Quality */}
            <NodeDropdown
              chipClassName="video-gen-chip"
              itemClassName="video-gen-model-item"
              icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="3.5" width="11" height="9" rx="1.6" stroke="currentColor" strokeWidth="1.3" /><path d="M5 7.8L7 9.6L10.6 6.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              value={localQuality}
              options={VIDEO_QUALITY_OPTIONS.map(v => ({ value: v, label: v }))}
              onChange={v => { setLocalQuality(v as VideoGenQuality); onQualityChange(v as VideoGenQuality); }}
              title="分辨率"
              isOpen={openMenu === 'quality'}
              onToggle={() => setOpenMenu(openMenu === 'quality' ? null : 'quality')}
              onClose={() => setOpenMenu(null)}
            />

            {/* Split */}
            <button
              className="video-gen-chip"
              title="拆分到显示节点"
              onClick={() => onSplitToDisplay?.()}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.3" y="3" width="5.6" height="10" rx="1.2" stroke="currentColor" strokeWidth="1.2" />
                <rect x="9.1" y="3" width="4.6" height="10" rx="1.2" stroke="currentColor" strokeWidth="1.2" />
                <path d="M7.9 8H9.1" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <span>拆分</span>
            </button>

            <button
              className={`video-gen-send ${isGenerating ? 'loading' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                handleGenerate();
              }}
              disabled={isGenerating || !canGenerate}
              title={isGenerating ? '生成中' : '生成视频'}
            >
              {isGenerating ? (
                <svg className="spin" width="18" height="18" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.25" />
                  <path d="M8 2A6 6 0 0 1 14 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 3V13M9 3L5.5 6.5M9 3L12.5 6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>

          {/* Reference Image Preview */}
          <ReferenceImageList
            inputImages={inputImages}
            inputVideoUrl={inputVideoUrl}
            inputAudioUrl={inputAudioUrl}
            onDragStart={preventNativeDrag}
          />

          <button className="video-gen-advanced-toggle" onClick={() => setShowAdvanced(v => !v)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d={showAdvanced ? 'M3 8.5L7 4.5L11 8.5' : 'M3 5.5L7 9.5L11 5.5'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Advanced Settings</span>
          </button>

          {showAdvanced && (
            <div className="video-gen-advanced-panel">
              <input
                type="range"
                min="3"
                max="12"
                value={localDuration}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setLocalDuration(val);
                  onDurationChange(val);
                }}
                className="video-gen-duration-slider"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <div className="video-gen-quick-row">
            {CREATIVE_PROMPTS.map((p, i) => (
              <button
                key={i}
                className="video-gen-quick-chip"
                onClick={(e) => {
                  e.stopPropagation();
                  setLocalPrompt(p);
                  onPromptChange(p);
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
