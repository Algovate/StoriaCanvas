import { LibraryCharacter } from '@/types/character';

export const CHARACTER_LIBRARY_STORAGE_KEY = 'storia.characters.my.v1';

/* ---------- Public character presets ---------- */

export const PUBLIC_CHARACTERS: LibraryCharacter[] = [
    {
        id: 'public-char-1',
        scope: 'public',
        name: 'Adrian Vale',
        description: 'A suave and enigmatic man with sharp features, known for his bold fashion and commanding presence.',
        visualPrompt: 'A handsome man in his late 20s, sharp jawline, dark slicked-back hair, wearing a bold black ensemble, confident stance, cinematic lighting',
        avatarUrl: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=400&q=80',
        referenceImages: [
            {
                id: 'ref-1a',
                url: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=1200&q=80',
                label: '正面',
            },
        ],
        traits: { age: '28', gender: 'Male', role: '主角', build: 'Athletic', hairColor: 'Black' },
        tags: ['portrait', 'fashion', 'male'],
        color: '#3b82f6',
        createdAt: '2026-02-18T00:00:00.000Z',
        updatedAt: '2026-02-18T00:00:00.000Z',
    },
    {
        id: 'public-char-2',
        scope: 'public',
        name: 'Sienna Blake',
        description: 'A vibrant young woman with a sporty, effortlessly cool style and a warm, approachable smile.',
        visualPrompt: 'A young woman in her mid-20s, warm skin tone, light brown hair in a ponytail, sporty casual outfit, energetic and confident, natural daylight',
        avatarUrl: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=400&q=80',
        referenceImages: [
            {
                id: 'ref-2a',
                url: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=1200&q=80',
                label: '正面',
            },
        ],
        traits: { age: '25', gender: 'Female', role: '主角', build: 'Slim', hairColor: 'Brown' },
        tags: ['portrait', 'sporty', 'female'],
        color: '#f59e0b',
        createdAt: '2026-02-18T00:00:00.000Z',
        updatedAt: '2026-02-18T00:00:00.000Z',
    },
    {
        id: 'public-char-3',
        scope: 'public',
        name: 'Kai Ren',
        description: 'A polished gentleman with a modern edge; his contemporary black suit style conveys authority and sophistication.',
        visualPrompt: 'An East-Asian man in his early 30s, clean-cut short black hair, wearing a contemporary black suit, calm and focused expression, studio lighting',
        avatarUrl: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=400&q=80',
        referenceImages: [
            {
                id: 'ref-3a',
                url: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80',
                label: '正面',
            },
        ],
        traits: { age: '31', gender: 'Male', role: '配角', build: 'Medium', hairColor: 'Black' },
        tags: ['portrait', 'suit', 'male'],
        color: '#8b5cf6',
        createdAt: '2026-02-18T00:00:00.000Z',
        updatedAt: '2026-02-18T00:00:00.000Z',
    },
    {
        id: 'public-char-4',
        scope: 'public',
        name: 'Elara Vance',
        description: 'A futuristic cyberpunk hacker with neon accents and a sharp, intelligent gaze.',
        visualPrompt: 'Young woman, cyberpunk style, neon blue hair streaks, futuristic headset, glowing interface reflections, dark tactical jacket, urban night background',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        referenceImages: [
            {
                id: 'ref-4a',
                url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80',
                label: '正面',
            },
        ],
        traits: { age: '24', gender: 'Female', role: '配角', build: 'Slim', hairColor: 'Multi' },
        tags: ['cyberpunk', 'sci-fi', 'hacker'],
        color: '#06b6d4',
        createdAt: '2026-02-18T00:00:00.000Z',
        updatedAt: '2026-02-18T00:00:00.000Z',
    },
    {
        id: 'public-char-5',
        scope: 'public',
        name: 'Arthur Pendelton',
        description: 'A grizzled detective from the 1940s, wearing a fedora and trench coat, with a weary but determined expression.',
        visualPrompt: 'Middle-aged man, 1940s noir style, fedora hat, trench coat, rainy street background, dramatic lighting, high contrast, monochrome',
        avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
        referenceImages: [
            {
                id: 'ref-5a',
                url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1200&q=80',
                label: '正面',
            },
        ],
        traits: { age: '45', gender: 'Male', role: '主角', build: 'Medium', hairColor: 'Grey' },
        tags: ['noir', 'detective', 'vintage'],
        color: '#71717a',
        createdAt: '2026-02-18T00:00:00.000Z',
        updatedAt: '2026-02-18T00:00:00.000Z',
    },
];

/* ---------- Storage helpers ---------- */

export const parseStoredMyCharacters = (raw: string | null): LibraryCharacter[] => {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter(
            (c): c is LibraryCharacter =>
                c &&
                typeof c.id === 'string' &&
                c.scope === 'my' &&
                typeof c.name === 'string' &&
                typeof c.avatarUrl === 'string'
        );
    } catch {
        return [];
    }
};

export const buildNewCharacter = (
    params: Pick<LibraryCharacter, 'name' | 'description' | 'visualPrompt' | 'avatarUrl'> &
        Partial<Pick<LibraryCharacter, 'alias' | 'referenceImages' | 'traits' | 'voice' | 'tags' | 'color'>>
): LibraryCharacter => {
    const now = new Date().toISOString();
    return {
        id: `my-char-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        scope: 'my',
        name: params.name.trim(),
        alias: params.alias,
        description: params.description,
        visualPrompt: params.visualPrompt,
        avatarUrl: params.avatarUrl,
        referenceImages: params.referenceImages ?? [],
        traits: params.traits ?? {},
        voice: params.voice,
        tags: params.tags ?? [],
        color: params.color,
        createdAt: now,
        updatedAt: now,
    };
};

/* ---------- Trait helpers ---------- */

export const ROLE_OPTIONS = ['主角', '配角', '反派', '群演'] as const;

export const ROLE_FILTER_OPTIONS = [
    { key: 'all', label: 'All' },
    ...ROLE_OPTIONS.map(r => ({ key: r, label: r })),
] as const;

export type RoleFilter = (typeof ROLE_FILTER_OPTIONS)[number]['key'];

export const matchesCharacter = (
    char: LibraryCharacter,
    roleFilter: RoleFilter,
    query: string
): boolean => {
    if (roleFilter !== 'all' && char.traits.role !== roleFilter) return false;
    if (!query) return true;
    const haystack = [char.name, ...(char.alias ?? []), ...char.tags, char.description, char.traits.role ?? '']
        .join(' ')
        .toLowerCase();
    return haystack.includes(query);
};

/* ---------- Auto-generate visual prompt from traits ---------- */

export const generateVisualPromptFromTraits = (
    name: string,
    traits: LibraryCharacter['traits']
): string => {
    const parts: string[] = [];
    if (traits.gender) parts.push(traits.gender);
    if (traits.age) parts.push(`age ${traits.age}`);
    if (traits.build) parts.push(`${traits.build} build`);
    if (traits.hairColor || traits.hairStyle) {
        const hair = [traits.hairColor, traits.hairStyle].filter(Boolean).join(' ');
        parts.push(`${hair} hair`);
    }
    if (traits.eyeColor) parts.push(`${traits.eyeColor} eyes`);
    if (traits.distinguishingFeatures) parts.push(traits.distinguishingFeatures);
    return parts.length ? `${name}, ${parts.join(', ')}` : name;
};
