import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CanvasItem } from '@/types';
import { normalizeTableData } from '@/lib/utils/tableData';
import { StoryboardNode } from '@/components/nodes/StoryboardNode';
import { VideoGenQuality, DEFAULT_VIDEO_MODEL, type ModelOption } from '@/components/nodes/nodePresets';
import { optimizeVideoPrompt } from '@/lib/utils/promptOptimizer';
import { optimizeTextPrompt } from '@/lib/utils/textUtils';
import { useNodeGeneration } from '@/hooks/node-logic/useNodeGeneration';
import { TextGenWorkbench, VideoGenWorkbench } from './NodeFullscreenOverlayWorkbenches';
import {
  AssetEditorLayout,
  AssetFormField,
  MediaPreview,
  RichTextFullscreen,
  ShapeFullscreen,
} from './NodeFullscreenOverlayEditors';
import './NodeFullscreenOverlay.css';
import { getItemUrl, getItemThumbnail, getItemPrompt, getItemContent } from '@/lib/canvas/canvasItemHelpers';

interface NodeFullscreenOverlayProps {
  item: CanvasItem;
  onClose: () => void;
  onUpdateItem?: (id: string, updates: Partial<CanvasItem>) => void;
  onSplitToDisplay?: (sourceNodeId: string) => void;
  onOpenApiSettings?: () => void;
}

const isImageType = (type: CanvasItem['type']) =>
  type === 'image' || type === 'image-display' || type === 'image-editor' || type === 'image-gen';

const isVideoType = (type: CanvasItem['type']) =>
  type === 'video' || type === 'video-display' || type === 'video-editor' || type === 'video-gen';

const isAudioType = (type: CanvasItem['type']) => type === 'audio-display';

export const NodeFullscreenOverlay: React.FC<NodeFullscreenOverlayProps> = ({
  item,
  onClose,
  onUpdateItem,
  onSplitToDisplay,
  onOpenApiSettings,
}) => {
  const mediaUrl = getItemUrl(item) || getItemThumbnail(item);
  const itemPrompt = getItemPrompt(item);
  const itemContent = getItemContent(item);
  const videoGenItem = item.type === 'video-gen' ? item : null;
  const isVideoGen = !!videoGenItem;
  const textGenItem = item.type === 'text-gen' ? item : null;
  const isTextGen = !!textGenItem;
  const characterItem = item.type === 'character' ? item : null;
  const sceneItem = item.type === 'scene' ? item : null;
  const isCharacter = !!characterItem;
  const isScene = !!sceneItem;
  const isShape = item.type === 'shape';
  const textEditorRef = useRef<HTMLDivElement>(null);
  const [videoPromptDraft, setVideoPromptDraft] = useState('');
  const [videoDurationDraft, setVideoDurationDraft] = useState<number>(5);
  const [videoQualityDraft, setVideoQualityDraft] = useState<VideoGenQuality>('720p');
  const [isOptimizingPrompt, setIsOptimizingPrompt] = useState(false);
  const [textPromptDraft, setTextPromptDraft] = useState('');
  const [textContentDraft, setTextContentDraft] = useState('');
  const [isOptimizingTextPrompt, setIsOptimizingTextPrompt] = useState(false);
  const [characterNameDraft, setCharacterNameDraft] = useState('');
  const [characterRoleDraft, setCharacterRoleDraft] = useState('');
  const [characterDescriptionDraft, setCharacterDescriptionDraft] = useState('');
  const [characterVisualPromptDraft, setCharacterVisualPromptDraft] = useState('');
  const [sceneNameDraft, setSceneNameDraft] = useState('');
  const [sceneDescriptionDraft, setSceneDescriptionDraft] = useState('');
  const [sceneVisualPromptDraft, setSceneVisualPromptDraft] = useState('');
  const [shapeContentDraft, setShapeContentDraft] = useState('');
  const { handleVideoGenerate, handleTextGenerate } = useNodeGeneration(item, onUpdateItem, undefined, onOpenApiSettings);

  useEffect(() => {
    if (!videoGenItem) return;
    setVideoPromptDraft(videoGenItem.prompt || '');
    setVideoDurationDraft(videoGenItem.duration || 5);
    setVideoQualityDraft((videoGenItem.videoQuality || '720p') as VideoGenQuality);
  }, [videoGenItem]);

  useEffect(() => {
    if (!textGenItem) return;
    setTextPromptDraft(textGenItem.prompt || '');
    setTextContentDraft(textGenItem.content || '');
  }, [textGenItem]);

  useEffect(() => {
    if (item.type !== 'text-editor') return;
    setTextContentDraft(itemContent || '');
  }, [item.type, itemContent]);

  useEffect(() => {
    if (!isCharacter || !characterItem) return;
    setCharacterNameDraft(characterItem.name || '');
    setCharacterRoleDraft(characterItem.role || '');
    setCharacterDescriptionDraft(characterItem.description || '');
    setCharacterVisualPromptDraft(characterItem.visualPrompt || '');
  }, [isCharacter, characterItem]);

  useEffect(() => {
    if (!isScene || !sceneItem) return;
    setSceneNameDraft(sceneItem.name || '');
    setSceneDescriptionDraft(sceneItem.description || '');
    setSceneVisualPromptDraft(sceneItem.visualPrompt || '');
  }, [isScene, sceneItem]);

  useEffect(() => {
    if (!isShape) return;
    setShapeContentDraft(itemContent || '');
  }, [isShape, itemContent]);

  useEffect(() => {
    if (item.type !== 'text-editor' || !textEditorRef.current) return;
    if (textEditorRef.current.innerHTML !== textContentDraft) {
      textEditorRef.current.innerHTML = textContentDraft;
    }
  }, [item.type, textContentDraft]);

  const title = useMemo(() => {
    switch (item.type) {
      case 'text-gen':
        return 'Text Generator';
      case 'image-gen':
        return 'Image Generator';
      case 'video-gen':
        return 'Video Generator';
      case 'image-display':
        return 'Image Display';
      case 'video-display':
        return 'Video Display';
      case 'image-editor':
        return 'Image Editor';
      case 'video-editor':
        return 'Video Editor';
      case 'table':
        return 'Table Node';
      case 'storyboard':
        return 'Storyboard Node';
      case 'audio-display':
        return 'Audio Node';
      case 'text':
        return 'Text Node';
      case 'text-editor':
        return 'Text Editor';
      case 'character':
        return 'Character Node';
      case 'scene':
        return 'Scene Node';
      case 'shape':
        return 'Shape Node';
      default:
        return `${item.type} Node`;
    }
  }, [item.type]);

  const tableData = useMemo(() => {
    if (item.type === 'table') return normalizeTableData(item.tableData);
    return [];
  }, [item]);

  const hasTypedContent =
    isImageType(item.type) ||
    isVideoType(item.type) ||
    isAudioType(item.type) ||
    item.type === 'text' ||
    item.type === 'text-editor' ||
    item.type === 'table' ||
    item.type === 'text-gen' ||
    item.type === 'storyboard' ||
    item.type === 'shape' ||
    item.type === 'character' ||
    item.type === 'scene';
  const canGenerateVideo = isVideoGen && videoPromptDraft.trim().length > 0;
  const isGeneratingVideo = videoGenItem?.status === 'generating';
  const videoStatus = videoGenItem?.status || 'idle';
  const videoProgress = typeof videoGenItem?.progress === 'number'
    ? Math.max(0, Math.min(100, Math.round(videoGenItem.progress)))
    : 0;

  const handleOptimizeVideoPrompt = async () => {
    const trimmed = videoPromptDraft.trim();
    if (!trimmed || isOptimizingPrompt || !isVideoGen) return;
    setIsOptimizingPrompt(true);
    try {
      const optimized = optimizeVideoPrompt(trimmed);
      setVideoPromptDraft(optimized);
      onUpdateItem?.(item.id, { prompt: optimized });
    } finally {
      setIsOptimizingPrompt(false);
    }
  };

  const handleGenerateVideo = useCallback(() => {
    if (!isVideoGen || !canGenerateVideo || isGeneratingVideo) return;
    const prompt = videoPromptDraft.trim();
    const selectedModelOption: ModelOption = {
      provider: videoGenItem?.modelProvider || DEFAULT_VIDEO_MODEL.provider,
      model: videoGenItem?.modelId || DEFAULT_VIDEO_MODEL.model,
      label: videoGenItem?.modelId || DEFAULT_VIDEO_MODEL.label,
    };
    onUpdateItem?.(item.id, {
      prompt,
      duration: videoDurationDraft,
      videoQuality: videoQualityDraft,
    });
    handleVideoGenerate({
      prompt,
      duration: videoDurationDraft,
      quality: videoQualityDraft,
      ratio: videoGenItem?.videoRatio || '16:9',
      referenceType: videoGenItem?.videoReferenceType,
      modelOption: selectedModelOption,
    });
  }, [
    isVideoGen,
    canGenerateVideo,
    isGeneratingVideo,
    videoPromptDraft,
    onUpdateItem,
    item.id,
    videoDurationDraft,
    videoQualityDraft,
    videoGenItem,
    handleVideoGenerate,
  ]);

  const handleVideoPromptBlur = () => {
    if (!isVideoGen) return;
    onUpdateItem?.(item.id, { prompt: videoPromptDraft });
  };

  const canGenerateText = isTextGen && textPromptDraft.trim().length > 0;
  const isGeneratingText = textGenItem?.status === 'generating';
  const textStatus = textGenItem?.status || 'idle';

  const handleOptimizeTextPrompt = async () => {
    const trimmed = textPromptDraft.trim();
    if (!trimmed || isOptimizingTextPrompt || !isTextGen) return;
    setIsOptimizingTextPrompt(true);
    try {
      const optimized = optimizeTextPrompt(trimmed);
      setTextPromptDraft(optimized);
      onUpdateItem?.(item.id, { prompt: optimized });
    } finally {
      setIsOptimizingTextPrompt(false);
    }
  };

  const handleGenerateText = useCallback(() => {
    if (!isTextGen || !canGenerateText || isGeneratingText) return;
    const prompt = textPromptDraft.trim();
    onUpdateItem?.(item.id, { prompt, content: textContentDraft });
    handleTextGenerate({ phase: 'start', prompt });
  }, [
    isTextGen,
    canGenerateText,
    isGeneratingText,
    textPromptDraft,
    onUpdateItem,
    item.id,
    textContentDraft,
    handleTextGenerate,
  ]);

  const handleTextPromptBlur = () => {
    if (!isTextGen) return;
    onUpdateItem?.(item.id, { prompt: textPromptDraft });
  };

  const handleCharacterFieldCommit = useCallback((
    field: 'name' | 'role' | 'description' | 'visualPrompt',
    value: string
  ) => {
    const next = value.trim();
    onUpdateItem?.(item.id, { [field]: next } as Partial<CanvasItem>);
  }, [onUpdateItem, item.id]);

  const handleSceneFieldCommit = useCallback((field: 'name' | 'description' | 'visualPrompt', value: string) => {
    const next = value.trim();
    onUpdateItem?.(item.id, { [field]: next } as Partial<CanvasItem>);
  }, [onUpdateItem, item.id]);

  useEffect(() => {
    if (!isVideoGen && !isTextGen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        if (isVideoGen) handleGenerateVideo();
        if (isTextGen) handleGenerateText();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVideoGen, isTextGen, onClose, handleGenerateVideo, handleGenerateText]);

  const renderNodeContent = () => (
    <>
      {item.type === 'video-gen' && (
        <VideoGenWorkbench
          item={item}
          mediaUrl={mediaUrl}
          promptDraft={videoPromptDraft}
          durationDraft={videoDurationDraft}
          qualityDraft={videoQualityDraft}
          isOptimizingPrompt={isOptimizingPrompt}
          canGenerate={canGenerateVideo}
          isGenerating={isGeneratingVideo}
          status={videoStatus}
          progress={videoProgress}
          onPromptChange={setVideoPromptDraft}
          onPromptBlur={handleVideoPromptBlur}
          onOptimizePrompt={handleOptimizeVideoPrompt}
          onGenerate={handleGenerateVideo}
          onDurationChange={(next) => {
            setVideoDurationDraft(next);
            onUpdateItem?.(item.id, { duration: next });
          }}
          onQualityChange={(next) => {
            setVideoQualityDraft(next);
            onUpdateItem?.(item.id, { videoQuality: next });
          }}
          onSplitToDisplay={onSplitToDisplay}
        />
      )}

      {isImageType(item.type) && (
        <MediaPreview kind="image" url={mediaUrl} emptyText="该图像节点还没有内容" />
      )}

      {isVideoType(item.type) && item.type !== 'video-gen' && (
        <MediaPreview kind="video" url={mediaUrl} emptyText="该视频节点还没有内容" />
      )}

      {isAudioType(item.type) && (
        <MediaPreview kind="audio" url={mediaUrl} emptyText="该音频节点还没有内容" />
      )}

      {item.type === 'text' && (
        <textarea
          className="node-fullscreen-text-editor"
          value={itemContent || ''}
          placeholder="输入文本内容..."
          onChange={(e) => onUpdateItem?.(item.id, { content: e.target.value })}
          onClick={(e) => e.stopPropagation()}
        />
      )}

      {item.type === 'text-gen' && (
        <TextGenWorkbench
          item={item}
          promptDraft={textPromptDraft}
          contentDraft={textContentDraft}
          isOptimizingPrompt={isOptimizingTextPrompt}
          canGenerate={canGenerateText}
          isGenerating={isGeneratingText}
          status={textStatus}
          onPromptChange={setTextPromptDraft}
          onPromptBlur={handleTextPromptBlur}
          onOptimizePrompt={handleOptimizeTextPrompt}
          onGenerate={handleGenerateText}
          onContentChange={(next) => {
            setTextContentDraft(next);
            onUpdateItem?.(item.id, { content: next });
          }}
        />
      )}

      {item.type === 'text-editor' && (
        <RichTextFullscreen
          contentRef={textEditorRef}
          content={textContentDraft}
          onContentChange={setTextContentDraft}
          onContentCommit={(next) => onUpdateItem?.(item.id, { content: next })}
        />
      )}

      {item.type === 'table' && (
        <div className="node-fullscreen-table-wrap">
          <table className="node-fullscreen-table">
            <tbody>
              {tableData.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td key={`${rIdx}-${cIdx}`}>
                      <input
                        value={cell}
                        className={`node-fullscreen-table-cell ${rIdx === 0 ? 'header' : ''}`}
                        onChange={(e) => {
                          const next = tableData.map((r) => [...r]);
                          next[rIdx][cIdx] = e.target.value;
                          onUpdateItem?.(item.id, { tableData: normalizeTableData(next) });
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {item.type === 'storyboard' && (
        <div className="node-fullscreen-storyboard-wrap">
          <StoryboardNode
            shots={item.storyboardShots}
            viewMode={item.storyboardView}
            onChange={(updates) => onUpdateItem?.(item.id, {
              ...(updates.shots ? { storyboardShots: updates.shots } : {}),
              ...(updates.viewMode ? { storyboardView: updates.viewMode } : {}),
              ...(updates.columns ? { storyboardColumns: updates.columns } : {}),
            })}
            visibleColumns={item.storyboardColumns}
          />
        </div>
      )}

      {item.type === 'character' && (
        <AssetEditorLayout mediaUrl={mediaUrl} mediaAlt={item.name} emptyText="无头像">
          <AssetFormField
            label="Name"
            value={characterNameDraft}
            onChange={setCharacterNameDraft}
            onBlur={() => handleCharacterFieldCommit('name', characterNameDraft)}
          />
          <AssetFormField
            label="Role"
            value={characterRoleDraft}
            onChange={setCharacterRoleDraft}
            onBlur={() => handleCharacterFieldCommit('role', characterRoleDraft)}
          />
          <AssetFormField
            label="Description"
            value={characterDescriptionDraft}
            multiline
            onChange={setCharacterDescriptionDraft}
            onBlur={() => handleCharacterFieldCommit('description', characterDescriptionDraft)}
          />
          <AssetFormField
            label="Visual Prompt"
            value={characterVisualPromptDraft}
            multiline
            onChange={setCharacterVisualPromptDraft}
            onBlur={() => handleCharacterFieldCommit('visualPrompt', characterVisualPromptDraft)}
          />
        </AssetEditorLayout>
      )}

      {item.type === 'scene' && (
        <AssetEditorLayout mediaUrl={mediaUrl} mediaAlt={item.name} emptyText="无场景图">
          <AssetFormField
            label="Name"
            value={sceneNameDraft}
            onChange={setSceneNameDraft}
            onBlur={() => handleSceneFieldCommit('name', sceneNameDraft)}
          />
          <AssetFormField
            label="Description"
            value={sceneDescriptionDraft}
            multiline
            onChange={setSceneDescriptionDraft}
            onBlur={() => handleSceneFieldCommit('description', sceneDescriptionDraft)}
          />
          <AssetFormField
            label="Visual Prompt"
            value={sceneVisualPromptDraft}
            multiline
            onChange={setSceneVisualPromptDraft}
            onBlur={() => handleSceneFieldCommit('visualPrompt', sceneVisualPromptDraft)}
          />
        </AssetEditorLayout>
      )}

      {item.type === 'shape' && (
        <ShapeFullscreen
          value={shapeContentDraft}
          onChange={setShapeContentDraft}
          onBlur={() => onUpdateItem?.(item.id, { content: shapeContentDraft })}
        />
      )}

      {!hasTypedContent && (
        <div className="node-fullscreen-empty">该节点类型暂不支持专用全屏编辑，已进入只读预览模式</div>
      )}
    </>
  );

  return (
    <div
      className="node-fullscreen-overlay"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div className="node-fullscreen-shell" onClick={(e) => e.stopPropagation()}>
        <div className="node-fullscreen-header">
          <div className="node-fullscreen-title-wrap">
            <span className="node-fullscreen-title">{title}</span>
            <span className="node-fullscreen-subtitle">ID: {item.id}</span>
          </div>
          <button className="node-fullscreen-close" onClick={onClose} title="Close fullscreen">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="node-fullscreen-body">{renderNodeContent()}</div>

        {!!itemPrompt && !isVideoGen && !isTextGen && (
          <div className="node-fullscreen-prompt">
            <span className="node-fullscreen-prompt-label">Prompt</span>
            <span className="node-fullscreen-prompt-text">{itemPrompt}</span>
          </div>
        )}
      </div>
    </div>
  );
};
