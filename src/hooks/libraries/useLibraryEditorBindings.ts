import { useCallback, RefObject } from 'react';
import { LibraryCharacter } from '@/types/character';
import { LibraryScene } from '@/types/scene';
import { useLibraryManager } from './useLibraryManager';

type LibraryManager = ReturnType<typeof useLibraryManager>;

interface UseLibraryEditorBindingsParams {
  libMgr: LibraryManager;
  openCharacterCreateModal: () => void;
  closeCharacterCreateModal: () => void;
  openSceneCreateModal: () => void;
  closeSceneCreateModal: () => void;
  mediaUploadInputRef: RefObject<HTMLInputElement | null>;
}

export function useLibraryEditorBindings({
  libMgr,
  openCharacterCreateModal,
  closeCharacterCreateModal,
  openSceneCreateModal,
  closeSceneCreateModal,
  mediaUploadInputRef,
}: UseLibraryEditorBindingsParams) {
  const openCharacterCreate = useCallback(() => {
    libMgr.startCreateCharacter();
    openCharacterCreateModal();
  }, [libMgr, openCharacterCreateModal]);

  const openCharacterEdit = useCallback((character: LibraryCharacter) => {
    libMgr.startEditCharacter(character);
    openCharacterCreateModal();
  }, [libMgr, openCharacterCreateModal]);

  const closeCharacterEditor = useCallback(() => {
    libMgr.clearCharacterEditor();
    closeCharacterCreateModal();
  }, [libMgr, closeCharacterCreateModal]);

  const openSceneCreate = useCallback(() => {
    libMgr.startCreateScene();
    openSceneCreateModal();
  }, [libMgr, openSceneCreateModal]);

  const openSceneEdit = useCallback((scene: LibraryScene) => {
    libMgr.startEditScene(scene);
    openSceneCreateModal();
  }, [libMgr, openSceneCreateModal]);

  const closeSceneEditor = useCallback(() => {
    libMgr.clearSceneEditor();
    closeSceneCreateModal();
  }, [libMgr, closeSceneCreateModal]);

  const triggerAssetUpload = useCallback(() => {
    mediaUploadInputRef.current?.click();
  }, [mediaUploadInputRef]);

  return {
    openCharacterCreate,
    openCharacterEdit,
    closeCharacterEditor,
    openSceneCreate,
    openSceneEdit,
    closeSceneEditor,
    triggerAssetUpload,
  };
}
