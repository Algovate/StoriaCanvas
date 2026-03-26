import React from 'react';
import { CanvasItem as CanvasItemType } from '@/types';
import { ImageGenNode, VideoGenNode, TextGenNode, ImageDisplayNode, VideoDisplayNode, AudioDisplayNode, TableNode, StoryboardNode, SimpleVideoNode, SimpleImageNode, SimpleTextNode, ShapeNode, TextEditorNode } from '@/components/nodes';
import type { VideoGenRatio, VideoGenQuality } from '@/components/nodes/nodePresets';
import { CharacterNode } from '@/components/nodes/CharacterNode';
import { SceneNode } from '@/components/nodes/SceneNode';

import './CanvasItem.css';
import { BaseNodeWrapper } from './BaseNodeWrapper';
import { useMediaUploads } from '@/hooks/node-logic/useMediaUploads';
import { useNodeGeneration } from '@/hooks/node-logic/useNodeGeneration';

interface CanvasItemComponentProps {
  item: CanvasItemType;
  isSelected: boolean;
  selectedCount?: number;
  hidePorts?: boolean;
  connectionDragActive?: boolean;
  onMouseDown: (e: React.MouseEvent) => void;
  onResizeStart?: (
    e: React.MouseEvent,
    itemId: string,
    direction: 'nw' | 'ne' | 'sw' | 'se'
  ) => void;
  onUpdateItem?: (id: string, updates: Partial<CanvasItemType>) => void;
  onPortMouseDown?: (e: React.MouseEvent, nodeId: string, portType: 'source' | 'target', portName: string) => void;
  onOpenApiSettings?: () => void;
  onGenerationError?: (message: string) => void;
  onSplitToDisplay?: (sourceNodeId: string) => void;
  onEmitProcessedImageResult?: (sourceNodeId: string, imageUrl: string) => void;
  highlightedPort?: string;
  inputImages?: Array<{ id: string; url: string }>;
  onNodeCompleted?: (item: CanvasItemType) => void;
  onCreateShotVideoNode?: (storyboardItemId: string, shot: import('@/types').StoryboardShot) => void;
  onBatchCreateShotVideoNodes?: (storyboardItemId: string, shots: import('@/types').StoryboardShot[]) => void;
}





export const CanvasItemComponent: React.FC<CanvasItemComponentProps> = ({
  item,
  isSelected,
  selectedCount = 0,
  hidePorts = false,
  connectionDragActive = false,
  onMouseDown,
  onResizeStart,
  onUpdateItem,
  onPortMouseDown,
  onOpenApiSettings,
  onGenerationError,
  onSplitToDisplay,
  onEmitProcessedImageResult,
  highlightedPort,
  inputImages,
  onNodeCompleted,
  onCreateShotVideoNode,
  onBatchCreateShotVideoNodes,
}) => {
  const isImageOutpainting = (item.type === 'image-display' || item.type === 'image-editor') && !!item.imageOutpainting;
  const preventNativeDrag = (e: React.DragEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('textarea, input, [contenteditable="true"]')) return;
    e.preventDefault();
  };



  // 处理生成节点的更新
  const handlePromptChange = (prompt: string) => {
    onUpdateItem?.(item.id, { prompt });
  };

  const handleDurationChange = (duration: number) => {
    onUpdateItem?.(item.id, { duration });
  };

  const handleQualityChange = (quality: VideoGenQuality) => {
    onUpdateItem?.(item.id, { videoQuality: quality });
  };

  const handleRatioChange = (ratio: VideoGenRatio) => {
    onUpdateItem?.(item.id, { videoRatio: ratio });
  };

  const handleReferenceTypeChange = (referenceType: 'first_last_frame' | 'omni') => {
    onUpdateItem?.(item.id, { videoReferenceType: referenceType });
  };

  const handleVideoModelChange = (modelOption: import('@/components/nodes/nodePresets').ModelOption) => {
    onUpdateItem?.(item.id, {
      modelId: modelOption.model,
      modelProvider: modelOption.provider,
    });
  };

  const handleImageUpdate = React.useCallback((updates: Partial<CanvasItemType>) => {
    onUpdateItem?.(item.id, updates);
  }, [onUpdateItem, item.id]);



  const { handleImageUpload, handleVideoUpload, handleAudioUpload } = useMediaUploads(item, onUpdateItem);
  const { handleGenerate, handleVideoGenerate, handleTextGenerate } = useNodeGeneration(
    item,
    onUpdateItem,
    onNodeCompleted,
    onOpenApiSettings,
    onGenerationError,
  );

  // 检查节点是否有输入/输出端口


  // 渲染生成节点
  if (item.type === 'image-gen') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <ImageGenNode
          id={item.id}
          isSelected={isSelected}
          selectedCount={selectedCount}
          prompt={item.prompt}
          status={item.status}
          progress={item.progress}
          generatedImageUrl={item.url}
          batchCount={item.imageBatchCount}
          imageUrls={item.imageUrls}
          activeImageIndex={item.imageActiveIndex}
          isCollapsed={item.imageCollapsed}
          imageAspectLockAxis={item.imageAspectLockAxis}
          inputImages={item.inputImages}
          onPromptChange={handlePromptChange}
          onGenerate={handleGenerate}
          onImageUpdate={handleImageUpdate}
          onOpenSettings={onOpenApiSettings}
          onSplitToDisplay={() => onSplitToDisplay?.(item.id)}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'text-gen') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <TextGenNode
          id={item.id}
          isSelected={isSelected}
          selectedCount={selectedCount}
          prompt={item.prompt}
          status={item.status}
          // progress prop not supported on TextGenNode
          generatedText={item.content}
          inputImages={item.inputImages}
          inputVideoUrl={item.inputVideoUrl}
          onPromptChange={handlePromptChange}
          onGenerate={handleTextGenerate}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'video-gen') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <VideoGenNode
          id={item.id}
          isSelected={isSelected}
          selectedCount={selectedCount}
          label={item.label}
          prompt={item.prompt}
          status={item.status}
          progress={item.progress}
          generatedVideoUrl={item.url}
          duration={item.duration || 6}
          quality={item.videoQuality || '720p'}
          ratio={item.videoRatio || '16:9'}
          modelId={item.modelId}
          modelProvider={item.modelProvider}
          referenceType={item.videoReferenceType || 'first_last_frame'}
          mode={(inputImages && inputImages.length > 0) ? 'image-to-video' : 'text-to-video'}
          inputImages={inputImages}
          inputVideoUrl={item.inputVideoUrl}
          inputAudioUrl={item.inputAudioUrl}
          onPromptChange={handlePromptChange}
          onDurationChange={handleDurationChange}
          onQualityChange={handleQualityChange}
          onRatioChange={handleRatioChange}
          onReferenceTypeChange={handleReferenceTypeChange}
          onModelChange={handleVideoModelChange}
          onGenerate={handleVideoGenerate}
          onOpenSettings={onOpenApiSettings}
          onSplitToDisplay={() => onSplitToDisplay?.(item.id)}
        />
      </BaseNodeWrapper>
    );
  }

  // 渲染展示节点
  if (item.type === 'image-display' || item.type === 'image-editor') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        isImageOutpainting={isImageOutpainting}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <ImageDisplayNode
          id={item.id}
          url={item.url}
          thumbnail={item.thumbnail}
          imageUrls={item.imageUrls}
          activeImageIndex={item.imageActiveIndex}
          isCollapsed={item.imageCollapsed}
          prompt={item.prompt}
          sourceId={item.sourceId}
          isSelected={isSelected}
          showContextToolbar={isSelected && selectedCount === 1}
          imageFit={item.imageFit}
          imageScale={item.imageScale}
          imageRotation={item.imageRotation}
          imageFlipX={item.imageFlipX}
          imageEnhanced={item.imageEnhanced}
          imageRedraw={item.imageRedraw}
          imageEraseMode={item.imageEraseMode}
          imageOutpainting={item.imageOutpainting}
          imageCutout={item.imageCutout}
          imageRelight={item.imageRelight}
          imageAnglePreset={item.imageAnglePreset}
          imageOutpaintRatio={item.imageOutpaintRatio}
          imageOutpaintOffsetX={item.imageOutpaintOffsetX}
          imageOutpaintOffsetY={item.imageOutpaintOffsetY}
          imageAspectLockAxis={item.imageAspectLockAxis}
          onUploadImage={handleImageUpload}
          onEmitProcessedImage={(imageUrl) => onEmitProcessedImageResult?.(item.id, imageUrl)}
          onImageUpdate={handleImageUpdate}
          onClearImage={() => onUpdateItem?.(item.id, {
            url: undefined,
            thumbnail: undefined,
            imageUrls: undefined,
            imageActiveIndex: undefined,
            imageCollapsed: undefined,
            imageBatchCount: undefined,
            imageAspectLockAxis: undefined,
            sourceId: undefined,
          })}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'video-display' || item.type === 'video-editor') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <VideoDisplayNode
          id={item.id}
          url={item.url}
          thumbnail={item.thumbnail}
          prompt={item.prompt}
          sourceId={item.sourceId}
          duration={item.duration || 5}
          title={item.type === 'video-editor' ? 'Video Editor' : 'Video'}
          onUploadVideo={handleVideoUpload}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'audio-display') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <AudioDisplayNode
          id={item.id}
          url={item.url}
          prompt={item.prompt}
          sourceId={item.sourceId}
          duration={item.duration || 5}
          onUploadAudio={handleAudioUpload}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'character') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <CharacterNode
          item={item as import('@/types').CharacterItem}
          isSelected={isSelected}
        />
      </BaseNodeWrapper>
    );
  }

  if (item.type === 'scene') {
    return (
      <BaseNodeWrapper
        item={item}
        isSelected={isSelected}
        selectedCount={selectedCount}
        hidePorts={hidePorts}
        connectionDragActive={connectionDragActive}
        highlightedPort={highlightedPort}
        onMouseDown={onMouseDown}
        onResizeStart={onResizeStart}
        onPortMouseDown={onPortMouseDown}
        preventNativeDrag={preventNativeDrag}
      >
        <SceneNode
          item={item as import('@/types').SceneItem}
          isSelected={isSelected}
        />
      </BaseNodeWrapper>
    );
  }

  // 原有的简单节点类型
  const renderContent = () => {
    switch (item.type) {
      case 'video':
        const videoItem = item as import('@/types').DisplayItem;
        return (
          <SimpleVideoNode
            id={item.id}
            width={item.width}
            height={item.height}
            content={videoItem.url}
            preventNativeDrag={preventNativeDrag}
          />
        );

      case 'image':
        const imageItem = item as import('@/types').DisplayItem;
        return (
          <SimpleImageNode
            id={item.id}
            width={item.width}
            height={item.height}
            thumbnail={imageItem.thumbnail}
            preventNativeDrag={preventNativeDrag}
          />
        );

      case 'text':
        return (
          <SimpleTextNode
            id={item.id}
            width={item.width}
            height={item.height}
            content={item.content}
            onUpdate={(updates) => onUpdateItem?.(item.id, updates)}
            preventNativeDrag={preventNativeDrag}
          />
        );

      case 'table':
        return (
          <div className="item-content item-table">
            <TableNode
              tableData={item.tableData}
              onChange={(tableData) => onUpdateItem?.(item.id, { tableData })}
            />
          </div>
        );

      case 'storyboard':
        return (
          <div className="item-content item-storyboard">
            <StoryboardNode
              shots={item.storyboardShots}
              viewMode={item.storyboardView}
              visibleColumns={item.storyboardColumns}
              onChange={(updates) =>
                onUpdateItem?.(item.id, {
                  ...(updates.shots ? { storyboardShots: updates.shots } : {}),
                  ...(updates.viewMode ? { storyboardView: updates.viewMode } : {}),
                  ...(updates.columns ? { storyboardColumns: updates.columns } : {}),
                })
              }
              onCreateVideoNode={onCreateShotVideoNode ? (shot) => onCreateShotVideoNode(item.id, shot) : undefined}
              onBatchCreateVideoNodes={onBatchCreateShotVideoNodes ? (shots) => onBatchCreateShotVideoNodes(item.id, shots) : undefined}
            />
          </div>
        );

      case 'shape':
        return <ShapeNode />;

      case 'text-editor':
        const textEditorItem = item as Extract<CanvasItemType, { type: 'text-editor' }>;
        return (
          <div className={`item-content item-text-editor ${textEditorItem.isExpanded ? 'expanded-host' : ''}`}>
            <TextEditorNode
              id={item.id}
              content={textEditorItem.content}
              isExpanded={textEditorItem.isExpanded}
              onUpdate={(updates) => onUpdateItem?.(item.id, updates)}
              preventNativeDrag={preventNativeDrag as any}
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <BaseNodeWrapper
      item={item}
      isSelected={isSelected}
      selectedCount={selectedCount}
      hidePorts={hidePorts}
      connectionDragActive={connectionDragActive}
      highlightedPort={highlightedPort}
      onMouseDown={onMouseDown}
      onResizeStart={onResizeStart}
      onPortMouseDown={onPortMouseDown}
      preventNativeDrag={preventNativeDrag}
    >
      {renderContent()}
    </BaseNodeWrapper>
  );
};
