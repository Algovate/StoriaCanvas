import { useCallback } from 'react';
import { Connection, CanvasItem, LineStyle, NodeType, Point, CharacterItem } from '@/types';
import { LibraryCharacter } from '@/types/character';

interface UseCharacterInjectionProps {
    items: CanvasItem[];
    selectedIds: string[];
    addItem: (type: NodeType, extras?: Partial<CanvasItem>, pos?: Point) => CanvasItem;
    updateItem: (id: string, updates: any) => void;
    setConnections: React.Dispatch<React.SetStateAction<Connection[]>>;
    currentLineStyle: LineStyle;
    closeLibrary: () => void;
    showToast: (message: string, type: 'info' | 'error') => void;
}

export function useCharacterInjection({
    items,
    selectedIds,
    addItem,
    updateItem,
    setConnections,
    currentLineStyle,
    closeLibrary,
    showToast,
}: UseCharacterInjectionProps) {

    const injectCharacter = useCallback((char: LibraryCharacter) => {
        // Check for single selected compatible node
        const selectedNode = selectedIds.length === 1
            ? items.find(i => i.id === selectedIds[0])
            : null;

        const characterExtras: Partial<CharacterItem> = {
            characterId: char.id,
            name: char.name,
            description: char.description,
            avatarUrl: char.avatarUrl,
            tags: char.tags,
            visualPrompt: char.visualPrompt,
            role: char.traits.role,
        };

        if (selectedNode && (selectedNode.type === 'image-gen' || selectedNode.type === 'video-gen')) {
            // Create Character Node and connect
            const position = {
                x: selectedNode.x - 360,
                y: selectedNode.y
            };

            const charNode = addItem('character', characterExtras, position);

            const targetPort = selectedNode.type === 'video-gen' ? 'reference_image' : 'input';
            const newConnection: Connection = {
                id: crypto.randomUUID(),
                sourceId: charNode.id,
                sourcePort: 'output',
                targetId: selectedNode.id,
                targetPort: targetPort,
                lineStyle: currentLineStyle,
            };

            setConnections(prev => [...prev, newConnection]);

            // Append prompt logic (optional, but good for context)
            const currentPrompt = (selectedNode as any).prompt || '';
            const newPrompt = currentPrompt
                ? `${currentPrompt}, ${char.visualPrompt}`
                : char.visualPrompt;

            updateItem(selectedNode.id, {
                prompt: newPrompt,
            } as any);

            closeLibrary();
            showToast(`Applied character "${char.name}" to node`, 'info');
        } else {
            // Just add the character node
            addItem('character', characterExtras);
            closeLibrary();
            showToast(`Character "${char.name}" added to canvas`, 'info');
        }
    }, [items, selectedIds, addItem, updateItem, setConnections, currentLineStyle, closeLibrary, showToast]);

    return { injectCharacter };
}
