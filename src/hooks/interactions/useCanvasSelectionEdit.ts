import { useCallback } from 'react';
import { CanvasItem } from '@/types';
import { LibraryCharacter } from '@/types/character';
import { LibraryScene } from '@/types/scene';

interface UseCanvasSelectionEditParams {
  selectedItems: CanvasItem[];
  myCharacters: LibraryCharacter[];
  publicCharacters: LibraryCharacter[];
  myScenes: LibraryScene[];
  publicScenes: LibraryScene[];
  onEditCharacter: (character: LibraryCharacter) => void;
  onEditScene: (scene: LibraryScene) => void;
}

export function useCanvasSelectionEdit({
  selectedItems,
  myCharacters,
  publicCharacters,
  myScenes,
  publicScenes,
  onEditCharacter,
  onEditScene,
}: UseCanvasSelectionEditParams) {
  const handleEditSelection = useCallback(() => {
    if (selectedItems.length !== 1) return;

    const item = selectedItems[0];

    if (item.type === 'character' && item.characterId) {
      const character = myCharacters.find((c) => c.id === item.characterId)
        || publicCharacters.find((c) => c.id === item.characterId);
      if (character) onEditCharacter(character);
      return;
    }

    if (item.type === 'scene' && item.sceneId) {
      const scene = myScenes.find((s) => s.id === item.sceneId)
        || publicScenes.find((s) => s.id === item.sceneId);
      if (scene) onEditScene(scene);
      return;
    }

  }, [
    selectedItems,
    myCharacters,
    publicCharacters,
    myScenes,
    publicScenes,
    onEditCharacter,
    onEditScene,
  ]);

  return {
    handleEditSelection,
  };
}
