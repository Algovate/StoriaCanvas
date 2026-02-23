import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

export interface GenerationHistoryItem {
    id: string;
    type: 'image-gen' | 'video-gen' | 'text-gen';
    prompt?: string;
    resultUrl?: string; // for image/video
    content?: string;   // for text
    thumbnail?: string;
    timestamp: number;
    nodeId?: string;
}

const HISTORY_STORAGE_KEY = 'storia.history.v1';
const HISTORY_UPDATE_EVENT = 'storia-history-update';
const MAX_HISTORY_ITEMS = 50;

export function useGenerationHistory() {
    const [historyItems, setHistoryItems] = useState<GenerationHistoryItem[]>([]);

    const loadFromStorage = useCallback(() => {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            if (raw) {
                setHistoryItems(JSON.parse(raw));
            } else {
                setHistoryItems([]);
            }
        } catch (e) {
            console.error('Failed to load generation history:', e);
        }
    }, []);

    useEffect(() => {
        loadFromStorage();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === HISTORY_STORAGE_KEY) {
                loadFromStorage();
            }
        };

        const handleCustomUpdate = () => {
            loadFromStorage();
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener(HISTORY_UPDATE_EVENT, handleCustomUpdate);

        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener(HISTORY_UPDATE_EVENT, handleCustomUpdate);
        };
    }, [loadFromStorage]);

    const saveToStorage = useCallback((items: GenerationHistoryItem[]) => {
        try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
            setHistoryItems(items);
            window.dispatchEvent(new Event(HISTORY_UPDATE_EVENT));
        } catch (e) {
            console.error('Failed to save generation history:', e);
        }
    }, []);

    const addHistoryItem = useCallback((item: Omit<GenerationHistoryItem, 'id' | 'timestamp'>) => {
        // Reload from storage first to ensure we have the latest list (avoiding race conditions with other tabs/instances)
        // Although in a single-threaded JS env, mostly we care about not overwriting recent adds if state was stale.
        // For simplicity, we rely on the current state being reasonably up to date via the event listener,
        // but arguably read-modify-write should be safer.
        // Let's read strictly from localStorage for the 'prev' to be safe.
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            const currentItems: GenerationHistoryItem[] = raw ? JSON.parse(raw) : [];

            const newItem: GenerationHistoryItem = {
                ...item,
                id: uuidv4(),
                timestamp: Date.now(),
            };

            const updated = [newItem, ...currentItems].slice(0, MAX_HISTORY_ITEMS);
            saveToStorage(updated);
        } catch (e) {
            console.error('Failed to add history item:', e);
        }
    }, [saveToStorage]);

    const deleteHistoryItem = useCallback((id: string) => {
        try {
            const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
            const currentItems: GenerationHistoryItem[] = raw ? JSON.parse(raw) : [];
            const updated = currentItems.filter(item => item.id !== id);
            saveToStorage(updated);
        } catch (e) {
            console.error('Failed to delete history item:', e);
        }
    }, [saveToStorage]);

    const clearHistory = useCallback(() => {
        saveToStorage([]);
    }, [saveToStorage]);

    return {
        historyItems,
        addHistoryItem,
        deleteHistoryItem,
        clearHistory,
    };
}
