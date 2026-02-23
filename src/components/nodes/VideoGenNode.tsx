import React, { useEffect, useState } from 'react';
import './VideoGenNode.css';
import { useFloatingComposerPlacement } from '@/hooks/generation/useFloatingComposerPlacement';
import { ReferenceImageList } from './ReferenceImageList';
import { cycleInList } from '@/lib/utils/cycle';
import { CREATIVE_PROMPTS, VIDEO_DURATION_OPTIONS, VIDEO_QUALITY_OPTIONS, VideoGenQuality } from './nodePresets';
import { optimizeVideoPrompt } from '@/lib/utils/promptOptimizer';
import { GenerationProgressOverlay } from './GenerationProgressOverlay';

export interface VideoGenerateEvent {
  prompt: string;
  duration: number;
  quality: VideoGenQuality;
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);
  const isGenerating = status === 'generating';
  const showComposer = isSelected && selectedCount === 1;

  const hasInputImages = inputImages.length > 0;
  // auto-switch mode based on inputs? or keep explicit?
  // User can still toggle mode, but usually having inputs implies image-to-video.
  // For now let's trust the passed mode or derived it in parent. 
  // actually component receives 'mode', let's use it.

  const isImageToVideo = mode === 'image-to-video' || hasInputImages;
  const canGenerate = localPrompt.trim() && (!isImageToVideo || hasInputImages);

  useEffect(() => {
    setLocalPrompt(prompt);
  }, [prompt]);

  useEffect(() => {
    setLocalDuration(duration);
  }, [duration]);

  useEffect(() => {
    setLocalQuality(quality);
  }, [quality]);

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
            <button className="video-gen-mini-btn" title={isImageToVideo ? '已是图生视频' : '切换到图生视频输入'}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <rect x="2.5" y="3.5" width="7" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <path d="M10.5 7L15 4.5V13.5L10.5 11V7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            </button>
            <div className="video-gen-toolbar-divider" />
            <button className="video-gen-mini-btn" title="运镜增强">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <circle cx="9" cy="9" r="3.2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M9 2.5V4.5M9 13.5V15.5M2.5 9H4.5M13.5 9H15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>

            {/* Composer Input Images List */}
            {/* Composer Input Images List removed - moved to ReferenceImageList at bottom */}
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
            <button
              className="video-gen-chip"
              onClick={() => {
                const next = cycleInList(localDuration as (typeof VIDEO_DURATION_OPTIONS)[number], VIDEO_DURATION_OPTIONS);
                setLocalDuration(next);
                onDurationChange(next);
              }}
              title="时长"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="5.2" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 5V8L10 9.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
              <span>{localDuration}s</span>
            </button>

            <button
              className="video-gen-chip"
              onClick={() => {
                const next = cycleInList(localQuality, VIDEO_QUALITY_OPTIONS);
                setLocalQuality(next);
                onQualityChange(next);
              }}
              title="分辨率"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <rect x="2.5" y="3.5" width="11" height="9" rx="1.6" stroke="currentColor" strokeWidth="1.3" />
                <path d="M5 7.8L7 9.6L10.6 6.4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{localQuality}</span>
            </button>

            <button className="video-gen-chip" title="模式">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M13 4L9.5 6.2V4H3V12H9.5V9.8L13 12V4Z" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <span>{isImageToVideo ? 'I2V' : 'T2V'}</span>
            </button>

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
              <div style={{ marginTop: 8 }}>
                <button className="video-gen-chip" onClick={() => onOpenSettings?.()}>
                  配置 API Key
                </button>
              </div>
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
