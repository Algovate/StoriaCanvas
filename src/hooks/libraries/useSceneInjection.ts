import { useCallback } from 'react';
import { Connection, CanvasItem, LineStyle, NodeType, Point, SceneItem } from '@/types';
import { LibraryScene } from '@/types/scene';

interface UseSceneInjectionProps {
    items: CanvasItem[];
    selectedIds: string[];
    addItem: (type: NodeType, extras?: Partial<CanvasItem>, pos?: Point) => CanvasItem;
    updateItem: (id: string, updates: any) => void;
    setConnections: React.Dispatch<React.SetStateAction<Connection[]>>;
    currentLineStyle: LineStyle;
    closeLibrary: () => void;
    showToast: (message: string, type: 'info' | 'error') => void;
}

export function useSceneInjection({
    items,
    selectedIds,
    addItem,
    updateItem,
    setConnections,
    currentLineStyle,
    closeLibrary,
    showToast,
}: UseSceneInjectionProps) {

    const injectScene = useCallback((scene: LibraryScene) => {
        // Check for single selected compatible node (optional logic)
        const selectedNode = selectedIds.length === 1
            ? items.find(i => i.id === selectedIds[0])
            : null;

        const sceneExtras: Partial<SceneItem> = {
            sceneId: scene.id,
            name: scene.name,
            description: scene.description,
            imageUrl: scene.imageUrl,
            tags: scene.tags,
            visualPrompt: scene.visualPrompt,
        };

        if (selectedNode && (selectedNode.type === 'video-gen' || selectedNode.type === 'image-gen' || selectedNode.type === 'storyboard')) {
            // Create Scene Node and connect
            const position = {
                x: selectedNode.x - 500, // Scenes are wider, place further left
                y: selectedNode.y
            };

            const sceneNode = addItem('scene', sceneExtras, position);

            // Connect logic
            let targetPort = 'input';
            if (selectedNode.type === 'video-gen') targetPort = 'reference_image'; // or 'inputImageUrl'

            const newConnection: Connection = {
                id: crypto.randomUUID(),
                sourceId: sceneNode.id,
                sourcePort: 'output',
                targetId: selectedNode.id,
                targetPort: targetPort,
                lineStyle: currentLineStyle,
            };

            setConnections(prev => [...prev, newConnection]);

            // Append prompt
            const currentPrompt = (selectedNode as any).prompt || '';
            const newPrompt = currentPrompt
                ? `${currentPrompt}, ${scene.visualPrompt}`
                : scene.visualPrompt;

            updateItem(selectedNode.id, {
                prompt: newPrompt
            } as any);

            closeLibrary();
            showToast(`Applied scene "${scene.name}" to node`, 'info');

        } else {
            // Just add the scene node
            addItem('scene', sceneExtras);
            closeLibrary();
            showToast(`Scene "${scene.name}" added to canvas`, 'info');
        }

    }, [items, selectedIds, addItem, updateItem, setConnections, currentLineStyle, closeLibrary, showToast]);

    return { injectScene };
}
