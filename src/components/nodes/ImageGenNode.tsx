import React, { useState, useEffect, useRef } from 'react';
import { useFloatingComposerPlacement } from '@/hooks/generation/useFloatingComposerPlacement';
import { applyLensComboPrompt, optimizeImagePrompt } from '@/lib/utils/promptOptimizer';
import { GenerationStatus } from '../../types';
import { getImageProvider } from '@/services/providers/registry';
import type { ModelProvider } from '@/services/providers/types';
import {
  BATCH_COUNT_OPTIONS,
  CREATIVE_PROMPTS,
  IMAGE_MODEL_OPTIONS,
  IMAGE_SIZE_MAP,
  ASPECT_RATIOS,
  MODEL_PROVIDER_CATEGORIES,
  ModelOption,
  DEFAULT_IMAGE_MODEL,
  ImageSizeMode,
  BatchCount,
} from './nodePresets';
import { GenerationProgressOverlay } from './GenerationProgressOverlay';
import { NodeDropdown } from './NodeDropdown';
import './NodeDropdown.css';
import './ImageGenNode.css';
import { ReferenceImageList } from './ReferenceImageList';
import { computeBestAspectFitNodeSize, type AspectFitAxis, type Size2D } from './mediaNodeLayout';
import { useExternalMediaGridLayout } from './useExternalMediaGridLayout';

export type ImageGenerateEvent =
  | { phase: 'start' }
  | { phase: 'progress'; progress: number }
  | { phase: 'success'; imageUrl: string; imageUrls?: string[]; batchCount?: BatchCount }
  | { phase: 'error'; reason?: string };

interface ImageGenNodeProps {
  id: string;
  isSelected?: boolean;
  selectedCount?: number;
  prompt?: string;
  status?: GenerationStatus;
  progress?: number;
  generatedImageUrl?: string;
  batchCount?: BatchCount;
  imageUrls?: string[];
  activeImageIndex?: number;
  isCollapsed?: boolean;
  imageAspectLockAxis?: AspectFitAxis;
  inputImages?: Array<{ id: string; url: string }>;
  onPromptChange: (prompt: string) => void;
  onGenerate: (event: ImageGenerateEvent) => void;
  onImageUpdate?: (updates: {
    imageUrls?: string[];
    imageActiveIndex?: number;
    imageCollapsed?: boolean;
    imageBatchCount?: BatchCount;
    url?: string;
    thumbnail?: string;
    width?: number;
    height?: number;
    imageAspectLockAxis?: AspectFitAxis;
    modelProvider?: ModelProvider;
    modelId?: string;
  }) => void;
  onOpenSettings?: () => void;
  onSplitToDisplay?: () => void;
}

export const ImageGenNode: React.FC<ImageGenNodeProps> = ({
  id: _id,
  isSelected = false,
  selectedCount = 0,
  prompt = '',
  status = 'idle',
  progress = 0,
  generatedImageUrl,
  batchCount = 1,
  imageUrls = [],
  activeImageIndex = 0,
  isCollapsed = true,
  imageAspectLockAxis = 'auto',
  inputImages,
  onPromptChange,
  onGenerate,
  onImageUpdate,
  onOpenSettings,
  onSplitToDisplay,
}) => {
  const [localPrompt, setLocalPrompt] = useState(prompt);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [sizeMode, setSizeMode] = useState<ImageSizeMode>('auto-2k');
  const [selectedModel, setSelectedModel] = useState<ModelOption>(DEFAULT_IMAGE_MODEL as ModelOption);
  const [useLensCombo, setUseLensCombo] = useState(false);
  const [localBatchCount, setLocalBatchCount] = useState<BatchCount>(batchCount);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [openMenu, setOpenMenu] = useState<'model' | 'size' | 'batch' | null>(null);
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);
  const [previewAspectRatio, setPreviewAspectRatio] = useState<number | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const lastAutoResizeSizeRef = useRef<Size2D | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalPrompt(prompt);
  }, [prompt]);

  useEffect(() => {
    setLocalBatchCount(batchCount);
  }, [batchCount]);

  useEffect(() => {
    // Jimeng image generation is fixed to 4 outputs in current integration.
    if (selectedModel.provider !== 'jimeng') return;
    if (localBatchCount !== 4) {
      setLocalBatchCount(4);
      onImageUpdate?.({ imageBatchCount: 4 });
    }
  }, [selectedModel.provider, localBatchCount, onImageUpdate]);

  useEffect(() => {
    if (!openMenu) return;
    const handleGlobalClick = (e: MouseEvent) => {
      if (!controlsRef.current?.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpenMenu(null); };
    document.addEventListener('mousedown', handleGlobalClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleGlobalClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const isGenerating = status === 'generating';
  const showComposer = isSelected && selectedCount === 1;
  const primaryInputImage = inputImages?.[0]?.url;
  const normalizedImageUrls = imageUrls.filter((u): u is string => typeof u === 'string' && u.length > 0);
  const hasGeneratedImages = normalizedImageUrls.length > 0;
  const previewImageUrl = hasGeneratedImages
    ? normalizedImageUrls[Math.max(0, Math.min(activeImageIndex, normalizedImageUrls.length - 1))]
    : (generatedImageUrl || primaryInputImage);
  const imageCount = hasGeneratedImages ? normalizedImageUrls.length : 0;
  const safeActiveIndex = Math.max(0, Math.min(activeImageIndex, Math.max(0, imageCount - 1)));
  const expandedGridImages = normalizedImageUrls.slice(0, 4);
  const showExternalGrid = hasGeneratedImages && !isCollapsed && imageCount > 1;
  const {
    externalGridSide,
    externalGridWidth,
    isExternalGridCompact,
    externalGridClassName,
  } = useExternalMediaGridLayout({
    showExternalGrid,
    expandedGridCount: expandedGridImages.length,
    frameRef: previewFrameRef,
  });

  useEffect(() => {
    if (!previewImageUrl || !hasGeneratedImages) {
      setPreviewAspectRatio(null);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const naturalW = Math.max(1, image.naturalWidth || 1);
      const naturalH = Math.max(1, image.naturalHeight || 1);
      setPreviewAspectRatio(naturalW / naturalH);
    };
    image.onerror = () => {
      if (!cancelled) setPreviewAspectRatio(null);
    };
    image.src = previewImageUrl;
    return () => {
      cancelled = true;
    };
  }, [previewImageUrl, hasGeneratedImages]);

  useEffect(() => {
    if (!previewAspectRatio || !hasGeneratedImages) return;
    const frame = previewFrameRef.current;
    const node = frame?.closest('.image-gen-node') as HTMLElement | null;
    if (!frame || !node) return;

    const frameWidth = frame.clientWidth;
    const frameHeight = frame.clientHeight;
    if (!frameWidth || !frameHeight) return;

    const { width: nextWidth, height: nextHeight } = computeBestAspectFitNodeSize({
      nodeWidth: node.clientWidth,
      nodeHeight: node.clientHeight,
      frameWidth,
      frameHeight,
      aspectRatio: previewAspectRatio,
      preferredAxis: imageAspectLockAxis,
      minNodeWidth: 220,
      minNodeHeight: 200,
    });

    const last = lastAutoResizeSizeRef.current;
    if (last && last.width === nextWidth && last.height === nextHeight) return;
    if (Math.abs(node.clientWidth - nextWidth) <= 1 && Math.abs(node.clientHeight - nextHeight) <= 1) return;

    lastAutoResizeSizeRef.current = { width: nextWidth, height: nextHeight };
    onImageUpdate?.({ width: nextWidth, height: nextHeight });
  }, [previewAspectRatio, hasGeneratedImages, imageAspectLockAxis, onImageUpdate]);

  const setActiveImage = (index: number) => {
    if (!hasGeneratedImages || index < 0 || index >= imageCount) return;
    const nextUrl = normalizedImageUrls[index];
    onImageUpdate?.({
      imageActiveIndex: index,
      url: nextUrl,
      thumbnail: nextUrl,
    });
  };

  const toggleCollapsed = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (imageCount <= 1) return;
    onImageUpdate?.({ imageCollapsed: !isCollapsed });
  };

  const { placement: composerPlacement, nodeRef, composerRef } = useFloatingComposerPlacement({
    isActive: showComposer,
    deps: [showAdvanced, localPrompt, isGenerating],
  });

  const handleGenerate = async () => {
    if (!localPrompt.trim()) return;

    onGenerate({ phase: 'start' });
    let pseudoProgress = 6;
    onGenerate({ phase: 'progress', progress: pseudoProgress });
    const progressTimer = setInterval(() => {
      const remaining = Math.max(0, 94 - pseudoProgress);
      const step = Math.max(1, Math.round(remaining * 0.12 + Math.random() * 2));
      pseudoProgress = Math.min(94, pseudoProgress + step);
      onGenerate({ phase: 'progress', progress: pseudoProgress });
    }, 450);

    try {
      const provider = getImageProvider(selectedModel.provider);

      // 解析图片尺寸
      const { width, height } = IMAGE_SIZE_MAP[sizeMode];
      const requestPrompt = useLensCombo
        ? applyLensComboPrompt(localPrompt, !!primaryInputImage)
        : localPrompt;

      const result = await provider.generateImage({
        prompt: requestPrompt,
        model: selectedModel.model,
        inputImageUrl: primaryInputImage || undefined,
        batchCount: localBatchCount,
        width,
        height,
      });
      const imageUrls = result.imageUrls;

      const imageUrl = imageUrls[0];
      if (imageUrl) {
        clearInterval(progressTimer);
        onGenerate({ phase: 'progress', progress: 99 });
        onGenerate({
          phase: 'success',
          imageUrl,
          imageUrls,
          batchCount: Math.min(4, imageUrls.length) as BatchCount,
        });
      } else {
        console.error('API Response:', result);
        throw new Error('无法解析 API 响应');
      }
    } catch (error) {
      clearInterval(progressTimer);
      console.error('Image generation error:', error);
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('API Key 未配置')) {
        onOpenSettings?.();
      }
      onGenerate({
        phase: 'error',
        reason: message || 'unknown error',
      });
    }
  };

  const handleOptimizePrompt = async () => {
    const trimmed = localPrompt.trim();
    if (!trimmed || isOptimizingPrompt) return;

    setIsOptimizingPrompt(true);
    try {
      const optimized = optimizeImagePrompt(trimmed);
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
    <div className="image-gen-node" ref={nodeRef}>
      <div className="image-gen-preview-title">Image</div>
      <div
        ref={previewFrameRef}
        className={`image-gen-preview-frame gen-progress-host ${isGenerating ? 'is-generating' : ''} ${showExternalGrid ? 'is-expanded-multi' : ''}`}
      >
        {imageCount > 1 && (
          <button
            className="image-gen-count-btn"
            onClick={toggleCollapsed}
            title={isCollapsed ? '展开图像列表' : '收起图像列表'}
          >
            <span>{imageCount}</span>
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)' }}>
              <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}

        {previewImageUrl ? (
          <div className="image-gen-preview-image-wrap">
            <img
              src={previewImageUrl}
              alt="Generated"
              className={`image-gen-preview-image ${hasGeneratedImages ? '' : 'is-reference'}`}
              draggable={false}
              onDragStart={preventNativeDrag}
            />
          </div>
        ) : (
          <div className="image-gen-preview-empty" />
        )}

        {showExternalGrid && (
          <div
            className={`media-external-grid side-${externalGridSide}`}
            style={externalGridWidth ? { width: `${externalGridWidth}px` } : undefined}
          >
            <div className={externalGridClassName}>
              {expandedGridImages.map((url, idx) => {
                const isActive = idx === safeActiveIndex;
                const hiddenCount = imageCount > 4 && idx === 3 ? imageCount - 4 : 0;
                return (
                  <button
                    key={`${url}-${idx}`}
                    className={`media-grid-item ${isActive ? 'active' : ''} ${expandedGridImages.length === 3 && idx === 2 && !isExternalGridCompact ? 'is-third' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImage(idx);
                    }}
                    title={`选择结果 ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt={`Generated ${idx + 1}`}
                      className="media-grid-image"
                      draggable={false}
                      onDragStart={preventNativeDrag}
                    />
                    {hiddenCount > 0 && <div className="media-grid-more">+{hiddenCount}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isGenerating && (
          <GenerationProgressOverlay progress={progress} label="Generating Image" />
        )}
      </div>

      {showComposer && (
        <div
          ref={composerRef}
          className={`image-gen-composer image-gen-composer-floating ${composerPlacement === 'above' ? 'above' : 'below'}`}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >


          <div className="image-gen-prompt-wrap">
            <textarea
              className="image-gen-prompt"
              placeholder="Type a prompt or press '/' for commands"
              value={localPrompt}
              onChange={(e) => setLocalPrompt(e.target.value)}
              onBlur={() => onPromptChange(localPrompt)}
              onClick={(e) => e.stopPropagation()}
            />
            <button
              className={`image-gen-prompt-opt-btn ${isOptimizingPrompt ? 'loading' : ''}`}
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

          <div className="image-gen-controls-row" ref={controlsRef}>
            {/* Model */}
            <NodeDropdown
              chipClassName="image-gen-chip"
              itemClassName="image-gen-model-item"
              icon={<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 2.5C6.1 2.5 4.5 4.1 4.5 6C4.5 8.2 6.2 9.2 8 11.5C9.8 9.2 11.5 8.2 11.5 6C11.5 4.1 9.9 2.5 8 2.5Z" stroke="currentColor" strokeWidth="1.3" /></svg>}
              value={selectedModel.model}
              label={selectedModel.label}
              categories={MODEL_PROVIDER_CATEGORIES}
              options={IMAGE_MODEL_OPTIONS.map(opt => ({ value: opt.model, label: opt.label, categoryId: opt.provider }))}
              onChange={v => {
                const found = IMAGE_MODEL_OPTIONS.find(o => o.model === v);
                if (found) {
                  setSelectedModel(found);
                  onImageUpdate?.({ modelProvider: found.provider, modelId: found.model });
                }
              }}
              title="模型"
              isOpen={openMenu === 'model'}
              onToggle={() => setOpenMenu(openMenu === 'model' ? null : 'model')}
              onClose={() => setOpenMenu(null)}
              wrapperClassName="image-gen-settings-trigger"
            />

            {/* Size / Aspect Ratio */}
            <div className="image-gen-settings-trigger">
              <button
                className={`image-gen-chip ${openMenu === 'size' ? 'active' : ''}`}
                title="尺寸与质量"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenu(openMenu === 'size' ? null : 'size');
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <rect x="2.5" y="4.5" width="11" height="7" rx="1" stroke="currentColor" strokeWidth="1.3" />
                </svg>
                <span>{sizeMode === 'auto-2k' ? 'Auto·2K' : sizeMode}</span>
              </button>
              {openMenu === 'size' && (
                <div className="image-gen-settings-popup" onClick={(e) => e.stopPropagation()}>
                  <div className="image-gen-settings-section">
                    <div className="image-gen-settings-label">Quality</div>
                    <button
                      className={`image-gen-quality-btn ${sizeMode === 'auto-2k' ? 'active' : ''}`}
                      onClick={() => setSizeMode('auto-2k')}
                    >
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <rect x="2" y="3" width="10" height="8" rx="1" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M4.5 7L6 9L9.5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Auto (2K)
                    </button>
                  </div>
                  <div className="image-gen-settings-section">
                    <div className="image-gen-settings-label">Aspect Ratio</div>
                    <div className="image-gen-ratio-grid">
                      {ASPECT_RATIOS.map((ratio) => (
                        <button
                          key={ratio.value}
                          className={`image-gen-ratio-item ${sizeMode === ratio.value ? 'active' : ''}`}
                          onClick={() => setSizeMode(ratio.value as ImageSizeMode)}
                        >
                          <div className="image-gen-ratio-icon" style={{
                            aspectRatio: ratio.value.replace(':', '/'),
                            width: ratio.value.startsWith('21') ? 18 : ratio.value.startsWith('16') ? 16 : 10,
                            height: ratio.value.startsWith('9') ? 16 : 10,
                            border: '1.2px solid currentColor',
                            borderRadius: 1
                          }} />
                          <span>{ratio.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <NodeDropdown
              chipClassName="image-gen-chip image-gen-chip-count"
              itemClassName="image-gen-model-item"
              value={localBatchCount}
              label={selectedModel.provider === 'jimeng' ? '4x' : `${localBatchCount}x`}
              options={BATCH_COUNT_OPTIONS.map(v => ({ value: v, label: `${v}x` }))}
              onChange={v => {
                if (selectedModel.provider === 'jimeng') return;
                setLocalBatchCount(Number(v) as BatchCount);
                onImageUpdate?.({ imageBatchCount: Number(v) as BatchCount });
              }}
              title="批量数量"
              isOpen={openMenu === 'batch'}
              onToggle={() => {
                if (selectedModel.provider === 'jimeng') return;
                setOpenMenu(openMenu === 'batch' ? null : 'batch');
              }}
              onClose={() => setOpenMenu(null)}
              wrapperClassName="image-gen-settings-trigger"
            />

            <button
              className={`image-gen-chip ${useLensCombo ? 'active' : ''}`}
              title="镜头组合"
              onClick={() => setUseLensCombo(!useLensCombo)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <circle cx="6" cy="8" r="3.3" stroke="currentColor" strokeWidth="1.3" />
                <circle cx="10.3" cy="8" r="3.3" stroke="currentColor" strokeWidth="1.3" />
              </svg>
              <span>Lens Combo</span>
            </button>

            <button
              className="image-gen-chip"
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
              className={`image-gen-send ${isGenerating ? 'loading' : ''}`}
              onClick={handleGenerate}
              disabled={isGenerating || !localPrompt.trim()}
              title={isGenerating ? '生成中' : '生成图像'}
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
            onDragStart={preventNativeDrag}
          />

          <button className="image-gen-advanced-toggle" onClick={() => setShowAdvanced(v => !v)}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d={showAdvanced ? 'M3 8.5L7 4.5L11 8.5' : 'M3 5.5L7 9.5L11 5.5'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Advanced Settings</span>
          </button>

          {showAdvanced && (
            <div className="image-gen-advanced-panel">
              <textarea
                className="image-gen-negative"
                placeholder="Negative prompt..."
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
              />
            </div>
          )}

          <div className="image-gen-quick-row">
            {CREATIVE_PROMPTS.map((p, i) => (
              <button
                key={i}
                className="image-gen-quick-chip"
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
