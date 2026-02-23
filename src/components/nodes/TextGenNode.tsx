import React, { useState, useEffect } from 'react';
import { useFloatingComposerPlacement } from '@/hooks/generation/useFloatingComposerPlacement';
import { ReferenceImageList } from './ReferenceImageList';
import './TextGenNode.css';

export type TextGenerateEvent =
  | { phase: 'start'; prompt: string }
  | { phase: 'success'; text: string }
  | { phase: 'error'; reason?: string };

import { optimizeTextPrompt } from '@/lib/utils/textUtils';
import { GenerationStatus } from '../../types';

interface TextGenNodeProps {
  id: string;
  isSelected?: boolean;
  selectedCount?: number;
  prompt?: string;
  status?: GenerationStatus;
  progress?: number;
  generatedText?: string;
  inputImageUrl?: string;
  inputImages?: Array<{ id: string; url: string }>;
  inputVideoUrl?: string;
  onPromptChange: (prompt: string) => void;
  onGenerate: (event: TextGenerateEvent) => void;
}

export const TextGenNode: React.FC<TextGenNodeProps> = ({
  id: _id,
  isSelected = false,
  selectedCount = 0,
  prompt = '',
  status = 'idle',
  generatedText,
  inputImageUrl,
  inputImages,
  inputVideoUrl,
  onPromptChange,
  onGenerate,
}) => {
  const [localPrompt, setLocalPrompt] = useState(prompt);
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);

  useEffect(() => {
    setLocalPrompt(prompt);
  }, [prompt]);

  const isGenerating = status === 'generating';
  const showComposer = isSelected && selectedCount === 1;

  const { placement: composerPlacement, nodeRef, composerRef } = useFloatingComposerPlacement({
    isActive: showComposer,
    deps: [localPrompt, isGenerating, inputImageUrl, inputImages, inputVideoUrl],
  });

  // const previewText = useMemo(() => (generatedText || '').trim(), [generatedText]);

  const handleGenerate = () => {
    const trimmed = localPrompt.trim();
    if (!trimmed) return;
    onGenerate({ phase: 'start', prompt: trimmed });
  };

  const handleOptimizePrompt = async () => {
    const trimmed = localPrompt.trim();
    if (!trimmed || isOptimizingPrompt) return;

    setIsOptimizingPrompt(true);
    // Simulate async optimization
    await new Promise(r => setTimeout(r, 600));
    const optimized = optimizeTextPrompt(trimmed);
    setLocalPrompt(optimized);
    onPromptChange(optimized);
    setIsOptimizingPrompt(false);
  };

  const preventNativeDrag = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
  };

  const renderEmptyState = () => {
    if (isGenerating) return 'Generating...';
    if (inputVideoUrl) return 'Video Linked';
    if (inputImageUrl || (inputImages && inputImages.length > 0)) return 'Image Linked';
    return 'Ready';
  };

  return (
    <div className="text-gen-node" ref={nodeRef}>
      <div className="text-gen-preview-title">Text Generation</div>
      <div className={`text-gen-preview-frame ${isGenerating ? 'is-generating' : ''}`}>
        {generatedText ? (
          <div className="text-gen-preview-content">
            {generatedText}
          </div>
        ) : (
          <div className="text-gen-preview-empty">
            {renderEmptyState()}
          </div>
        )}
      </div>

      {showComposer && (
        <div
          ref={composerRef}
          className={`text-gen-composer text-gen-composer-floating ${composerPlacement === 'above' ? 'above' : 'below'}`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-gen-prompt-wrap">
            <textarea
              className="text-gen-prompt"
              placeholder="Type instruction..."
              value={localPrompt}
              onChange={(e) => setLocalPrompt(e.target.value)}
              onBlur={() => onPromptChange(localPrompt)}
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className={`text-gen-prompt-opt-btn ${isOptimizingPrompt ? 'loading' : ''}`}
              title="Optimize Prompt"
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

          <div className="text-gen-controls-row">
            <div style={{ flex: 1 }} />
            <button
              className={`text-gen-send ${isGenerating ? 'loading' : ''}`}
              onClick={handleGenerate}
              disabled={isGenerating || !localPrompt.trim()}
              title={isGenerating ? 'Generating' : 'Generate'}
            >
              {isGenerating ? (
                <svg className="spin" width="18" height="18" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.25" />
                  <path d="M8 2A6 6 0 0 1 14 8" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M3 9h12m0 0l-4-4m4 4l-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </div>

          {/* Reference Media Preview (Images + Video) */}
          <ReferenceImageList
            inputImageUrl={inputImageUrl}
            inputImages={inputImages}
            inputVideoUrl={inputVideoUrl}
            onDragStart={preventNativeDrag}
          />
        </div>
      )}
    </div>
  );
};
