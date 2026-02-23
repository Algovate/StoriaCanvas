import { useState, useCallback, useMemo, useEffect } from 'react';
import { LibraryScene } from '@/types/scene';
import {
    SCENE_LIBRARY_STORAGE_KEY,
    PUBLIC_SCENES,
    parseStoredMyScenes,
} from '@/lib/libraries/sceneLibrary';

function mergeScene(existing: LibraryScene | null, incoming: LibraryScene): LibraryScene {
    return {
        ...(existing ?? incoming),
        ...incoming,
        createdAt: existing?.createdAt ?? incoming.createdAt,
        updatedAt: new Date().toISOString(),
    };
}

export function useSceneLibrary() {
    const [myScenes, setMyScenes] = useState<LibraryScene[]>(() =>
        parseStoredMyScenes(localStorage.getItem(SCENE_LIBRARY_STORAGE_KEY))
    );

    useEffect(() => {
        localStorage.setItem(SCENE_LIBRARY_STORAGE_KEY, JSON.stringify(myScenes));
    }, [myScenes]);

    const publicScenes = useMemo(() => PUBLIC_SCENES, []);

    const addScene = useCallback((scene: LibraryScene) => {
        setMyScenes(prev => [scene, ...prev]);
    }, []);

    const updateScene = useCallback((id: string, updates: Partial<LibraryScene>) => {
        setMyScenes(prev =>
            prev.map(s =>
                s.id === id ? { ...s, ...updates, updatedAt: new Date().toISOString() } : s
            )
        );
    }, []);

    const upsertScene = useCallback((scene: LibraryScene) => {
        setMyScenes(prev => {
            const existing = prev.find(s => s.id === scene.id) ?? null;
            if (!existing) {
                return [{ ...scene, updatedAt: new Date().toISOString() }, ...prev];
            }
            return prev.map(s => (s.id === scene.id ? mergeScene(existing, scene) : s));
        });
    }, []);

    const deleteScene = useCallback((id: string) => {
        setMyScenes(prev => prev.filter(s => s.id !== id));
    }, []);

    return {
        publicScenes,
        myScenes,
        addScene,
        updateScene,
        upsertScene,
        deleteScene,
    };
}
