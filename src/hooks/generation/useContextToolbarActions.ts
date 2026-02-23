import { useCallback } from 'react';
import { CanvasItem } from '@/types';
import { isMediaAssetCandidate } from '@/lib/libraries/assetsLibrary';

interface UseContextToolbarActionsParams {
  selectedItems: CanvasItem[];
  openCreateAssetModal: () => void;
  openFullscreen: (itemId: string) => void;
  alignSelected: (direction: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  distributeSelected: (direction: 'horizontal' | 'vertical') => void;
}

const FULLSCREEN_TYPES = new Set<CanvasItem['type']>([
  'video',
  'image',
  'text',
  'table',
  'storyboard',
  'shape',
  'image-editor',
  'video-editor',
  'text-gen',
  'text-editor',
  'image-gen',
  'video-gen',
  'image-display',
  'video-display',
  'audio-display',
  'character',
  'scene',
]);

export function useContextToolbarActions({
  selectedItems,
  openCreateAssetModal,
  openFullscreen,
  alignSelected,
  distributeSelected,
}: UseContextToolbarActionsParams) {
  const selectedSingle = selectedItems.length === 1 ? selectedItems[0] : null;
  const canOpenFullscreen = selectedSingle
    ? (FULLSCREEN_TYPES.has(selectedSingle.type) || isMediaAssetCandidate(selectedSingle))
    : false;

  const handleCreateAsset = useCallback(() => {
    if (!selectedSingle) return;
    if (!isMediaAssetCandidate(selectedSingle)) return;
    openCreateAssetModal();
  }, [selectedSingle, openCreateAssetModal]);

  const handleFullscreen = useCallback(() => {
    if (!selectedSingle) return;
    if (!FULLSCREEN_TYPES.has(selectedSingle.type) && !isMediaAssetCandidate(selectedSingle)) return;
    openFullscreen(selectedSingle.id);
  }, [selectedSingle, openFullscreen]);

  const onCreateAsset = selectedSingle && isMediaAssetCandidate(selectedSingle)
    ? handleCreateAsset
    : undefined;

  const onFullscreen = selectedSingle && canOpenFullscreen ? handleFullscreen : undefined;

  return {
    onCreateAsset,
    onFullscreen,
    onAlignLeft: () => alignSelected('left'),
    onAlignCenter: () => alignSelected('center'),
    onAlignRight: () => alignSelected('right'),
    onAlignTop: () => alignSelected('top'),
    onAlignMiddle: () => alignSelected('middle'),
    onAlignBottom: () => alignSelected('bottom'),
    onDistributeHorizontal: () => distributeSelected('horizontal'),
    onDistributeVertical: () => distributeSelected('vertical'),
  };
}
