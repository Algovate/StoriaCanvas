import { Dispatch, SetStateAction, useCallback, useMemo, useState } from 'react';
import { buildAssetFromItem, isMediaAssetCandidate } from '@/lib/libraries/assetsLibrary';
import { CanvasItem } from '@/types';
import { AssetCategory, LibraryAsset } from '@/types/assets';

interface UseAssetCreationFlowParams {
  items: CanvasItem[];
  selectedIds: string[];
  addMyAsset: (asset: LibraryAsset) => void;
  setMyAssets: Dispatch<SetStateAction<LibraryAsset[]>>;
  showToast: (message: string, type?: 'error' | 'info') => void;
}

export function useAssetCreationFlow({
  items,
  selectedIds,
  addMyAsset,
  setMyAssets,
  showToast,
}: UseAssetCreationFlowParams) {
  const [createAssetTargetId, setCreateAssetTargetId] = useState<string | null>(null);

  const selectedPrimaryItem = useMemo(
    () => (selectedIds.length === 1 ? items.find((item) => item.id === selectedIds[0]) || null : null),
    [items, selectedIds]
  );

  const createAssetTargetItem = useMemo(() => {
    if (!createAssetTargetId) return null;
    return items.find((item) => item.id === createAssetTargetId) || null;
  }, [items, createAssetTargetId]);

  const openCreateAssetModal = useCallback((itemId?: string) => {
    const target = itemId
      ? items.find((item) => item.id === itemId) || null
      : selectedPrimaryItem;

    if (!target) {
      showToast('请先选中一个节点', 'error');
      return;
    }

    if (!isMediaAssetCandidate(target)) {
      showToast('仅图像/视频/音频文件可创建资产', 'error');
      return;
    }

    setCreateAssetTargetId(target.id);
  }, [items, selectedPrimaryItem, showToast]);

  const closeCreateAssetModal = useCallback(() => {
    setCreateAssetTargetId(null);
  }, []);

  const handleCreateAsset = useCallback((params: { name: string; category: AssetCategory; coverUrl: string }) => {
    if (!createAssetTargetItem) return;
    try {
      const created = buildAssetFromItem(createAssetTargetItem, {
        name: params.name,
        category: params.category,
        coverUrl: params.coverUrl,
        scope: 'my',
      });
      addMyAsset(created);
      showToast('已保存到 My Assets', 'info');
      closeCreateAssetModal();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '创建资产失败', 'error');
    }
  }, [createAssetTargetItem, addMyAsset, showToast, closeCreateAssetModal]);

  const handleAddToExistingAsset = useCallback((params: { assetId: string; category: AssetCategory; coverUrl: string }) => {
    if (!createAssetTargetItem) return;
    try {
      const payload = buildAssetFromItem(createAssetTargetItem, {
        name: createAssetTargetItem.type,
        category: params.category,
        coverUrl: params.coverUrl,
        scope: 'my',
      }).payload;

      setMyAssets((prev) => prev.map((asset) => (
        asset.id === params.assetId
          ? {
            ...asset,
            category: params.category,
            coverUrl: params.coverUrl || asset.coverUrl,
            payload,
            updatedAt: new Date().toISOString(),
          }
          : asset
      )));
      showToast('资产已更新', 'info');
      closeCreateAssetModal();
    } catch (error) {
      showToast(error instanceof Error ? error.message : '更新资产失败', 'error');
    }
  }, [createAssetTargetItem, setMyAssets, showToast, closeCreateAssetModal]);

  return {
    createAssetTargetItem,
    openCreateAssetModal,
    closeCreateAssetModal,
    handleCreateAsset,
    handleAddToExistingAsset,
  };
}
