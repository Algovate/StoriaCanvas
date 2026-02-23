export type SceneScope = 'my' | 'public';

export interface LibraryScene {
    id: string;
    scope: SceneScope;
    name: string;
    description: string;
    visualPrompt: string;
    imageUrl: string; // The scene background/reference image
    tags: string[];
    createdAt: string;
    updatedAt: string;
}
