export interface CharacterReference {
    id: string;
    url: string;
    thumbnail?: string;
    label?: string;           // e.g. "正面", "侧面", "全身"
}

export interface CharacterVoice {
    voiceId?: string;
    provider?: string;
    pitch?: number;
    speed?: number;
}

export interface CharacterTraits {
    age?: string;
    gender?: string;
    role?: string;            // "主角", "配角", "反派"
    build?: string;
    hairStyle?: string;
    hairColor?: string;
    eyeColor?: string;
    distinguishingFeatures?: string;
}

export type CharacterScope = 'my' | 'public';

export interface LibraryCharacter {
    id: string;
    scope: CharacterScope;
    name: string;
    alias?: string[];
    description: string;
    visualPrompt: string;
    avatarUrl: string;
    referenceImages: CharacterReference[];
    traits: CharacterTraits;
    voice?: CharacterVoice;
    tags: string[];
    color?: string;           // accent color for storyboard labels
    createdAt: string;
    updatedAt: string;
}
