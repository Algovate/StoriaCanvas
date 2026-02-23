import { useState, useCallback, useEffect } from 'react';
import { useCharacterLibrary } from './useCharacterLibrary';
import { useSceneLibrary } from './useSceneLibrary';
import { ASSET_LIBRARY_STORAGE_KEY, parseStoredMyAssets } from '@/lib/libraries/assetsLibrary';
import { LibraryAsset } from '@/types/assets';
import { LibraryScene } from '@/types/scene';
import { LibraryCharacter } from '@/types/character';

interface UseLibraryManagerProps {
    onShowToast: (message: string, type: 'info' | 'error') => void;
}

export function useLibraryManager({ onShowToast }: UseLibraryManagerProps) {
    const charLib = useCharacterLibrary();
    const [characterToEdit, setCharacterToEdit] = useState<LibraryCharacter | null>(null);

    const sceneLib = useSceneLibrary();
    const [sceneToEdit, setSceneToEdit] = useState<LibraryScene | null>(null);

    const [myAssets, setMyAssets] = useState<LibraryAsset[]>(() => {
        return parseStoredMyAssets(localStorage.getItem(ASSET_LIBRARY_STORAGE_KEY));
    });

    useEffect(() => {
        localStorage.setItem(ASSET_LIBRARY_STORAGE_KEY, JSON.stringify(myAssets));
    }, [myAssets]);

    const handleDeleteMyAsset = useCallback((assetId: string) => {
        setMyAssets(prev => prev.filter(a => a.id !== assetId));
        onShowToast('Asset removed from library', 'info');
    }, [onShowToast]);

    const addMyAsset = useCallback((asset: LibraryAsset) => {
        setMyAssets(prev => [asset, ...prev]);
    }, []);


    const startCreateScene = useCallback(() => {
        setSceneToEdit(null);
    }, []);

    const startEditScene = useCallback((scene: LibraryScene) => {
        setSceneToEdit(scene);
    }, []);

    const clearSceneEditor = useCallback(() => {
        setSceneToEdit(null);
    }, []);

    const handleSaveScene = useCallback((scene: LibraryScene) => {
        const isEdit = Boolean(sceneToEdit);
        sceneLib.upsertScene(scene);
        onShowToast(`Scene "${scene.name}" ${isEdit ? 'updated' : 'created'}`, 'info');
        setSceneToEdit(null);
    }, [sceneToEdit, sceneLib, onShowToast]);


    const startCreateCharacter = useCallback(() => {
        setCharacterToEdit(null);
    }, []);

    const startEditCharacter = useCallback((char: LibraryCharacter) => {
        setCharacterToEdit(char);
    }, []);

    const clearCharacterEditor = useCallback(() => {
        setCharacterToEdit(null);
    }, []);

    const handleSaveCharacter = useCallback((char: LibraryCharacter) => {
        const isEdit = Boolean(characterToEdit);
        charLib.upsertCharacter(char);
        onShowToast(`Character "${char.name}" ${isEdit ? 'updated' : 'created'}`, 'info');
        setCharacterToEdit(null);
    }, [characterToEdit, charLib, onShowToast]);


    return {
        charLib,
        sceneLib,

        myAssets,
        setMyAssets,
        addMyAsset,
        handleDeleteMyAsset,

        sceneToEdit,
        startCreateScene,
        startEditScene,
        clearSceneEditor,
        handleSaveScene,

        characterToEdit,
        startCreateCharacter,
        startEditCharacter,
        clearCharacterEditor,
        handleSaveCharacter,
    };
}
