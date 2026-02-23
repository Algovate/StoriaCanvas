import { CanvasItem } from '@/types';

const getCharacterOrScenePrompt = (item: CanvasItem): string | undefined => {
    if (item.type === 'character' || item.type === 'scene') {
        return item.visualPrompt;
    }
    return undefined;
};

const getCharacterOrSceneMedia = (item: CanvasItem): string | undefined => {
    if (item.type === 'character') return item.avatarUrl;
    if (item.type === 'scene') return item.imageUrl;
    return undefined;
};

export function getItemPrompt(item: CanvasItem): string | undefined {
    const prompt = getCharacterOrScenePrompt(item);
    if (prompt) return prompt;
    return 'prompt' in item ? item.prompt : undefined;
}

export function getItemUrl(item: CanvasItem): string | undefined {
    const media = getCharacterOrSceneMedia(item);
    if (media) return media;
    return 'url' in item ? (item as any).url : undefined;
}

export function getItemThumbnail(item: CanvasItem): string | undefined {
    const media = getCharacterOrSceneMedia(item);
    if (media) return media;
    return 'thumbnail' in item ? (item as any).thumbnail : undefined;
}

export function getItemContent(item: CanvasItem): string | undefined {
    return 'content' in item ? item.content : undefined;
}

export function getItemDuration(item: CanvasItem): number | undefined {
    return 'duration' in item ? item.duration : undefined;
}

export function getItemStatus(item: CanvasItem) {
    return 'status' in item ? item.status : undefined;
}
