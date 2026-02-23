import { LibraryScene } from '@/types/scene';

export const SCENE_LIBRARY_STORAGE_KEY = 'storia-scene-library';

export const PUBLIC_SCENES: LibraryScene[] = [
    {
        id: 'scene-cyberpunk-street',
        scope: 'public',
        name: 'Cyberpunk Street',
        description: 'Neon-lit rainy street in a futuristic city',
        visualPrompt: 'cyberpunk city street, neon lights, rain, wet pavement, futuristic architecture, night time, cinematic lighting',
        imageUrl: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        tags: ['Sci-Fi', 'Urban', 'Night'],
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
    },
    {
        id: 'scene-modern-office',
        scope: 'public',
        name: 'Modern Office',
        description: 'Bright modern office space with floor-to-ceiling windows',
        visualPrompt: 'modern office interior, open plan, glass walls, natural light, city view, professional atmosphere',
        imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        tags: ['Interior', 'Work', 'Day'],
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
    },
    {
        id: 'scene-fantasy-forest',
        scope: 'public',
        name: 'Fantasy Forest',
        description: 'Magical forest with glowing plants and ancient trees',
        visualPrompt: 'enchanted forest, bioluminescent plants, ancient trees, ethereal fog, magical atmosphere, fantasy art',
        imageUrl: 'https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        tags: ['Fantasy', 'Nature', 'Magic'],
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
    },
    {
        id: 'scene-cozy-living-room',
        scope: 'public',
        name: 'Cozy Living Room',
        description: 'Warm living room with a fireplace and comfortable furniture',
        visualPrompt: 'cozy living room, fireplace, warm lighting, comfortable sofa, rug, home interior, evening',
        imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        tags: ['Interior', 'Home', 'Cozy'],
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z',
    },
];

export function parseStoredMyScenes(json: string | null): LibraryScene[] {
    if (!json) return [];
    try {
        return JSON.parse(json);
    } catch (e) {
        console.error('Failed to parse stored scenes', e);
        return [];
    }
}

export type SceneFilter = 'all' | 'interior' | 'exterior' | 'nature' | 'urban';

export const SCENE_FILTER_OPTIONS: { key: SceneFilter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'interior', label: 'Interior' },
    { key: 'exterior', label: 'Exterior' },
    { key: 'nature', label: 'Nature' },
    { key: 'urban', label: 'Urban' },
];

const SCENE_FILTER_TAG_ALIASES: Record<Exclude<SceneFilter, 'all'>, string[]> = {
    interior: ['interior', 'home', 'office'],
    exterior: ['exterior', 'outdoor', 'street', 'city'],
    nature: ['nature'],
    urban: ['urban'],
};

export const matchesScene = (scene: LibraryScene, filter: SceneFilter, query: string): boolean => {
    // Filter matching
    if (filter !== 'all') {
        const lowerTags = scene.tags.map(t => t.toLowerCase());
        const aliases = SCENE_FILTER_TAG_ALIASES[filter];
        const matches = aliases.some(tag => lowerTags.includes(tag));

        if (!matches) return false;
    }

    // Query matching
    if (!query) return true;
    const q = query.toLowerCase();
    const haystack = [scene.name, scene.description, ...scene.tags].join(' ').toLowerCase();
    return haystack.includes(q);
};

export function buildNewScene(data: Partial<LibraryScene>): LibraryScene {
    return {
        id: `scene-${Date.now()}`,
        scope: 'my',
        name: data.name || 'New Scene',
        description: data.description || '',
        visualPrompt: data.visualPrompt || '',
        imageUrl: data.imageUrl || '',
        tags: data.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}
