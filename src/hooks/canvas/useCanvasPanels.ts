import { useState, useCallback } from 'react';

export type LibraryMode = 'media' | 'characters' | 'scenes';

export function useCanvasPanels() {
    const [showApiSettings, setShowApiSettings] = useState(false);
    const [showChatPanel, setShowChatPanel] = useState(false);
    const [historyPanelOpen, setHistoryPanelOpen] = useState(false);

    // Unified library panel (media + characters + scenes)
    const [libraryOpen, setLibraryOpen] = useState(false);
    const [libraryInitialMode, setLibraryInitialMode] = useState<LibraryMode>('media');
    const [characterCreateModalOpen, setCharacterCreateModalOpen] = useState(false);
    const [sceneCreateModalOpen, setSceneCreateModalOpen] = useState(false);

    const openApiSettings = useCallback(() => setShowApiSettings(true), []);
    const closeApiSettings = useCallback(() => setShowApiSettings(false), []);

    const openChatPanel = useCallback(() => setShowChatPanel(true), []);
    const closeChatPanel = useCallback(() => setShowChatPanel(false), []);

    const openHistoryPanel = useCallback(() => setHistoryPanelOpen(true), []);
    const closeHistoryPanel = useCallback(() => setHistoryPanelOpen(false), []);

    const openLibrary = useCallback((mode: LibraryMode = 'media') => {
        setLibraryInitialMode(mode);
        setLibraryOpen(true);
    }, []);
    const closeLibrary = useCallback(() => setLibraryOpen(false), []);

    const openCharacterCreateModal = useCallback(() => setCharacterCreateModalOpen(true), []);
    const closeCharacterCreateModal = useCallback(() => setCharacterCreateModalOpen(false), []);

    const openSceneCreateModal = useCallback(() => setSceneCreateModalOpen(true), []);
    const closeSceneCreateModal = useCallback(() => setSceneCreateModalOpen(false), []);

    return {
        showApiSettings,
        openApiSettings,
        closeApiSettings,

        showChatPanel,
        openChatPanel,
        closeChatPanel,

        historyPanelOpen,
        openHistoryPanel,
        closeHistoryPanel,

        libraryOpen,
        libraryInitialMode,
        openLibrary,
        closeLibrary,

        characterCreateModalOpen,
        openCharacterCreateModal,
        closeCharacterCreateModal,

        sceneCreateModalOpen,
        openSceneCreateModal,
        closeSceneCreateModal,
    };
}
