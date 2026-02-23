import { useCallback, Dispatch, SetStateAction } from 'react';
import { CanvasItem } from '@/types';
import { getItemContent, getItemPrompt, getItemUrl } from '@/lib/canvas/canvasItemHelpers';

interface UseCanvasContextMenuActionsParams {
  contextMenuItemId: string | null;
  items: CanvasItem[];
  copiedItem: CanvasItem | null;
  setCopiedItem: Dispatch<SetStateAction<CanvasItem | null>>;
  addItem: (type: CanvasItem['type'], extras?: Partial<CanvasItem>) => CanvasItem;
  duplicateSelected: () => void;
  deleteSelected: () => void;
  openCreateAssetModal: (itemId?: string) => void;
  closeContextMenu: () => void;
  showToast: (message: string, type?: 'error' | 'info') => void;
}

export function useCanvasContextMenuActions({
  contextMenuItemId,
  items,
  copiedItem,
  setCopiedItem,
  addItem,
  duplicateSelected,
  deleteSelected,
  openCreateAssetModal,
  closeContextMenu,
  showToast,
}: UseCanvasContextMenuActionsParams) {
  const handleContextCopy = useCallback(() => {
    const item = contextMenuItemId ? items.find((node) => node.id === contextMenuItemId) : null;
    if (!item) return;
    setCopiedItem({ ...item });
    showToast('节点已复制', 'info');
    closeContextMenu();
  }, [contextMenuItemId, items, setCopiedItem, showToast, closeContextMenu]);

  const handleContextPaste = useCallback(() => {
    if (!copiedItem) return;
    const safeExtras: Partial<CanvasItem> = { ...copiedItem };
    delete safeExtras.id;
    delete safeExtras.x;
    delete safeExtras.y;
    delete safeExtras.zIndex;
    delete safeExtras.groupId;
    delete safeExtras.ports;
    delete safeExtras.type;
    addItem(copiedItem.type, safeExtras);
    showToast('已粘贴节点', 'info');
    closeContextMenu();
  }, [copiedItem, addItem, showToast, closeContextMenu]);

  const handleContextDuplicate = useCallback(() => {
    duplicateSelected();
    closeContextMenu();
  }, [duplicateSelected, closeContextMenu]);

  const handleContextDelete = useCallback(() => {
    deleteSelected();
    closeContextMenu();
  }, [deleteSelected, closeContextMenu]);

  const handleContextCreateAsset = useCallback(() => {
    if (contextMenuItemId) {
      openCreateAssetModal(contextMenuItemId);
    }
    closeContextMenu();
  }, [contextMenuItemId, openCreateAssetModal, closeContextMenu]);

  const handleContextCopyToClipboard = useCallback(async () => {
    const item = contextMenuItemId ? items.find((node) => node.id === contextMenuItemId) : null;
    if (!item) return;
    const text = getItemUrl(item) || getItemContent(item) || getItemPrompt(item) || '';
    if (!text) {
      showToast('无可复制内容', 'error');
      closeContextMenu();
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('已复制到剪贴板', 'info');
    } catch {
      showToast('复制失败', 'error');
    }
    closeContextMenu();
  }, [contextMenuItemId, items, showToast, closeContextMenu]);

  return {
    handleContextCopy,
    handleContextPaste,
    handleContextDuplicate,
    handleContextDelete,
    handleContextCreateAsset,
    handleContextCopyToClipboard,
  };
}
