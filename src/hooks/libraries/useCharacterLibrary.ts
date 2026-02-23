import { useState, useCallback, useMemo, useEffect } from 'react';
import { LibraryCharacter } from '@/types/character';
import {
    CHARACTER_LIBRARY_STORAGE_KEY,
    PUBLIC_CHARACTERS,
    parseStoredMyCharacters,
} from '@/lib/libraries/characterLibrary';

function mergeCharacter(existing: LibraryCharacter | null, incoming: LibraryCharacter): LibraryCharacter {
    return {
        ...(existing ?? incoming),
        ...incoming,
        createdAt: existing?.createdAt ?? incoming.createdAt,
        updatedAt: new Date().toISOString(),
    };
}

export function useCharacterLibrary() {
    const [myCharacters, setMyCharacters] = useState<LibraryCharacter[]>(() =>
        parseStoredMyCharacters(localStorage.getItem(CHARACTER_LIBRARY_STORAGE_KEY))
    );

    useEffect(() => {
        localStorage.setItem(CHARACTER_LIBRARY_STORAGE_KEY, JSON.stringify(myCharacters));
    }, [myCharacters]);

    const publicCharacters = useMemo(() => PUBLIC_CHARACTERS, []);

    const addCharacter = useCallback((char: LibraryCharacter) => {
        setMyCharacters(prev => [char, ...prev]);
    }, []);

    const updateCharacter = useCallback((id: string, updates: Partial<LibraryCharacter>) => {
        setMyCharacters(prev =>
            prev.map(c =>
                c.id === id ? { ...c, ...updates, updatedAt: new Date().toISOString() } : c
            )
        );
    }, []);

    const upsertCharacter = useCallback((char: LibraryCharacter) => {
        setMyCharacters(prev => {
            const existing = prev.find(c => c.id === char.id) ?? null;
            if (!existing) {
                return [{ ...char, updatedAt: new Date().toISOString() }, ...prev];
            }
            return prev.map(c => (c.id === char.id ? mergeCharacter(existing, char) : c));
        });
    }, []);

    const deleteCharacter = useCallback((id: string) => {
        setMyCharacters(prev => prev.filter(c => c.id !== id));
    }, []);

    return {
        publicCharacters,
        myCharacters,
        addCharacter,
        updateCharacter,
        upsertCharacter,
        deleteCharacter,
    };
}
