import React from 'react';
import { CanvasItem } from '@/types';
import { ReferenceImageList } from '@/components/nodes/ReferenceImageList';
import { VideoGenQuality, VIDEO_DURATION_OPTIONS, VIDEO_QUALITY_OPTIONS } from '@/components/nodes/nodePresets';

type VideoGenCanvasItem = Extract<CanvasItem, { type: 'video-gen' }>;
type TextGenCanvasItem = Extract<CanvasItem, { type: 'text-gen' }>;

interface VideoGenWorkbenchProps {
  item: VideoGenCanvasItem;
  mediaUrl?: string;
  promptDraft: string;
  durationDraft: number;
  qualityDraft: VideoGenQuality;
  isOptimizingPrompt: boolean;
  canGenerate: boolean;
  isGenerating: boolean;
  status: string;
  progress: number;
  onPromptChange: (value: string) => void;
  onPromptBlur: () => void;
  onOptimizePrompt: () => void | Promise<void>;
  onGenerate: () => void;
  onDurationChange: (duration: number) => void;
  onQualityChange: (quality: VideoGenQuality) => void;
  onSplitToDisplay?: (sourceNodeId: string) => void;
}

export const VideoGenWorkbench: React.FC<VideoGenWorkbenchProps> = ({
  item,
  mediaUrl,
  promptDraft,
  durationDraft,
  qualityDraft,
  isOptimizingPrompt,
  canGenerate,
  isGenerating,
  status,
  progress,
  onPromptChange,
  onPromptBlur,
  onOptimizePrompt,
  onGenerate,
  onDurationChange,
  onQualityChange,
  onSplitToDisplay,
}) => (
  <div className="video-gen-workbench">
    <aside className="video-gen-workbench-controls">
      <div className="video-gen-workbench-section">
        <div className="video-gen-workbench-section-title">Prompt</div>
        <textarea
          className="video-gen-workbench-prompt"
          value={promptDraft}
          placeholder="Describe the motion, camera, mood, and scene..."
          onChange={(e) => onPromptChange(e.target.value)}
          onBlur={onPromptBlur}
          disabled={isGenerating}
        />
        <div className="video-gen-workbench-actions">
          <button
            className="video-gen-workbench-btn ghost"
            onClick={() => { void onOptimizePrompt(); }}
            disabled={!promptDraft.trim() || isOptimizingPrompt || isGenerating}
          >
            {isOptimizingPrompt ? 'Optimizing...' : 'Optimize'}
          </button>
          <button
            className="video-gen-workbench-btn primary"
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </div>

      <div className="video-gen-workbench-section">
        <div className="video-gen-workbench-section-title">Parameters</div>
        <label className="video-gen-workbench-field">
          <span>Duration</span>
          <select
            value={durationDraft}
            disabled={isGenerating}
            onChange={(e) => onDurationChange(parseInt(e.target.value, 10))}
          >
            {VIDEO_DURATION_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}s</option>
            ))}
          </select>
        </label>
        <label className="video-gen-workbench-field">
          <span>Quality</span>
          <select
            value={qualityDraft}
            disabled={isGenerating}
            onChange={(e) => onQualityChange(e.target.value as VideoGenQuality)}
          >
            {VIDEO_QUALITY_OPTIONS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="video-gen-workbench-section">
        <div className="video-gen-workbench-section-title">Inputs</div>
        <div className="video-gen-workbench-input-grid">
          <div><strong>First frame:</strong> {item.videoFirstFrameUrl ? 'Connected' : 'None'}</div>
          <div><strong>Last frame:</strong> {item.videoLastFrameUrl ? 'Connected' : 'None'}</div>
          <div><strong>Input video:</strong> {item.inputVideoUrl ? 'Connected' : 'None'}</div>
          <div><strong>Input audio:</strong> {item.inputAudioUrl ? 'Connected' : 'None'}</div>
        </div>
        <ReferenceImageList
          inputImages={item.inputImages}
          inputVideoUrl={item.inputVideoUrl}
          inputAudioUrl={item.inputAudioUrl}
          onDragStart={(e) => e.preventDefault()}
        />
      </div>
    </aside>

    <section className="video-gen-workbench-preview">
      {mediaUrl ? (
        <video
          src={mediaUrl}
          className="node-fullscreen-media"
          controls
          autoPlay
          preload="metadata"
          onDragStart={(e) => e.preventDefault()}
        />
      ) : (
        <div className="node-fullscreen-empty">No generated video yet</div>
      )}
      <div className="video-gen-workbench-footer">
        <span className={`video-gen-workbench-status status-${status}`}>
          {status}
        </span>
        {isGenerating && (
          <div className="video-gen-workbench-progress">
            <div className="video-gen-workbench-progress-bar">
              <span style={{ width: `${progress}%` }} />
            </div>
            <span>{progress}%</span>
          </div>
        )}
        <button
          className="video-gen-workbench-btn"
          onClick={() => onSplitToDisplay?.(item.id)}
          disabled={!item.url}
        >
          Split to Display
        </button>
      </div>
    </section>
  </div>
);

interface TextGenWorkbenchProps {
  item: TextGenCanvasItem;
  promptDraft: string;
  contentDraft: string;
  isOptimizingPrompt: boolean;
  canGenerate: boolean;
  isGenerating: boolean;
  status: string;
  onPromptChange: (value: string) => void;
  onPromptBlur: () => void;
  onOptimizePrompt: () => void | Promise<void>;
  onGenerate: () => void;
  onContentChange: (value: string) => void;
}

export const TextGenWorkbench: React.FC<TextGenWorkbenchProps> = ({
  item,
  promptDraft,
  contentDraft,
  isOptimizingPrompt,
  canGenerate,
  isGenerating,
  status,
  onPromptChange,
  onPromptBlur,
  onOptimizePrompt,
  onGenerate,
  onContentChange,
}) => (
  <div className="text-gen-workbench">
    <aside className="text-gen-workbench-controls">
      <div className="text-gen-workbench-section">
        <div className="text-gen-workbench-section-title">Prompt</div>
        <textarea
          className="text-gen-workbench-prompt"
          value={promptDraft}
          placeholder="输入文本生成指令..."
          onChange={(e) => onPromptChange(e.target.value)}
          onBlur={onPromptBlur}
          disabled={isGenerating}
        />
        <div className="text-gen-workbench-actions">
          <button
            className="text-gen-workbench-btn ghost"
            onClick={() => { void onOptimizePrompt(); }}
            disabled={!promptDraft.trim() || isOptimizingPrompt || isGenerating}
          >
            {isOptimizingPrompt ? 'Optimizing...' : 'Optimize'}
          </button>
          <button
            className="text-gen-workbench-btn primary"
            onClick={onGenerate}
            disabled={!canGenerate || isGenerating}
          >
            {isGenerating ? 'Generating...' : 'Generate'}
          </button>
        </div>
      </div>
      <div className="text-gen-workbench-section">
        <div className="text-gen-workbench-section-title">Inputs</div>
        <div className="text-gen-workbench-input-grid">
          <div><strong>Image inputs:</strong> {item.inputImages?.length || (item.inputImageUrl ? 1 : 0)}</div>
          <div><strong>Video input:</strong> {item.inputVideoUrl ? 'Connected' : 'None'}</div>
        </div>
        <ReferenceImageList
          inputImageUrl={item.inputImageUrl}
          inputImages={item.inputImages}
          inputVideoUrl={item.inputVideoUrl}
          onDragStart={(e) => e.preventDefault()}
        />
      </div>
    </aside>
    <section className="text-gen-workbench-output">
      <textarea
        className="node-fullscreen-text-editor text-gen-output-editor"
        value={contentDraft}
        placeholder="生成结果将显示在这里..."
        onChange={(e) => onContentChange(e.target.value)}
        onClick={(e) => e.stopPropagation()}
      />
      <div className="text-gen-workbench-footer">
        <span className={`text-gen-workbench-status status-${status}`}>{status}</span>
        <span className="text-gen-hint">Ctrl/Cmd + Enter 快速生成</span>
      </div>
    </section>
  </div>
);
