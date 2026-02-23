import { CanvasItem } from '@/types';

export interface AlignmentGuides {
    vertical: number | null;
    horizontal: number | null;
    verticalLabel?: '左' | '中' | '右';
    horizontalLabel?: '上' | '中' | '下';
    verticalSource?: string;
    horizontalSource?: string;
    verticalTargetAnchor?: '左' | '中' | '右';
    horizontalTargetAnchor?: '上' | '中' | '下';
}

export const EMPTY_ALIGNMENT_GUIDES: AlignmentGuides = {
    vertical: null,
    horizontal: null,
    verticalLabel: undefined,
    horizontalLabel: undefined,
    verticalSource: undefined,
    horizontalSource: undefined,
    verticalTargetAnchor: undefined,
    horizontalTargetAnchor: undefined,
};

export function getNodeTypeLabel(type: CanvasItem['type']): string {
    switch (type) {
        case 'image-gen':
            return '图像生成';
        case 'video-gen':
            return '视频生成';
        case 'image-display':
            return '图像展示';
        case 'video-display':
            return '视频展示';
        case 'video-editor':
            return '视频编辑';
        case 'text':
            return '文本';
        case 'text-gen':
            return '文本生成';
        default:
            return '节点';
    }
}

export function getSnappedRectPosition(
    items: CanvasItem[],
    ignoreIds: string[],
    x: number,
    y: number,
    width: number,
    height: number,
    snapEnabled: boolean,
    snapThreshold: number
): { x: number; y: number } & AlignmentGuides {
    if (!snapEnabled) {
        return {
            x,
            y,
            vertical: null,
            horizontal: null,
            verticalLabel: undefined,
            horizontalLabel: undefined,
            verticalSource: undefined,
            horizontalSource: undefined,
            verticalTargetAnchor: undefined,
            horizontalTargetAnchor: undefined,
        };
    }

    const threshold = snapThreshold;
    const currentLeft = x;
    const currentCenterX = x + width / 2;
    const currentRight = x + width;
    const currentTop = y;
    const currentCenterY = y + height / 2;
    const currentBottom = y + height;

    let snappedX = x;
    let snappedY = y;
    let bestXDelta = threshold + 1;
    let bestYDelta = threshold + 1;
    let verticalGuide: number | null = null;
    let horizontalGuide: number | null = null;
    let verticalLabel: '左' | '中' | '右' | undefined;
    let horizontalLabel: '上' | '中' | '下' | undefined;
    let verticalSource: string | undefined;
    let horizontalSource: string | undefined;
    let verticalTargetAnchor: '左' | '中' | '右' | undefined;
    let horizontalTargetAnchor: '上' | '中' | '下' | undefined;

    const ignoreSet = new Set(ignoreIds);
    items.forEach(other => {
        if (ignoreSet.has(other.id)) return;
        const candidatesX: Array<{ value: number; anchor: '左' | '中' | '右' }> = [
            { value: other.x, anchor: '左' },
            { value: other.x + other.width / 2, anchor: '中' },
            { value: other.x + other.width, anchor: '右' },
        ];
        const candidatesY: Array<{ value: number; anchor: '上' | '中' | '下' }> = [
            { value: other.y, anchor: '上' },
            { value: other.y + other.height / 2, anchor: '中' },
            { value: other.y + other.height, anchor: '下' },
        ];

        candidatesX.forEach(target => {
            const targetX = target.value;
            const leftDelta = Math.abs(currentLeft - targetX);
            if (leftDelta < bestXDelta && leftDelta <= threshold) {
                bestXDelta = leftDelta;
                snappedX = targetX;
                verticalGuide = targetX;
                verticalLabel = '左';
                verticalSource = getNodeTypeLabel(other.type);
                verticalTargetAnchor = target.anchor;
            }

            const centerDelta = Math.abs(currentCenterX - targetX);
            if (centerDelta < bestXDelta && centerDelta <= threshold) {
                bestXDelta = centerDelta;
                snappedX = targetX - width / 2;
                verticalGuide = targetX;
                verticalLabel = '中';
                verticalSource = getNodeTypeLabel(other.type);
                verticalTargetAnchor = target.anchor;
            }

            const rightDelta = Math.abs(currentRight - targetX);
            if (rightDelta < bestXDelta && rightDelta <= threshold) {
                bestXDelta = rightDelta;
                snappedX = targetX - width;
                verticalGuide = targetX;
                verticalLabel = '右';
                verticalSource = getNodeTypeLabel(other.type);
                verticalTargetAnchor = target.anchor;
            }
        });

        candidatesY.forEach(target => {
            const targetY = target.value;
            const topDelta = Math.abs(currentTop - targetY);
            if (topDelta < bestYDelta && topDelta <= threshold) {
                bestYDelta = topDelta;
                snappedY = targetY;
                horizontalGuide = targetY;
                horizontalLabel = '上';
                horizontalSource = getNodeTypeLabel(other.type);
                horizontalTargetAnchor = target.anchor;
            }

            const centerDelta = Math.abs(currentCenterY - targetY);
            if (centerDelta < bestYDelta && centerDelta <= threshold) {
                bestYDelta = centerDelta;
                snappedY = targetY - height / 2;
                horizontalGuide = targetY;
                horizontalLabel = '中';
                horizontalSource = getNodeTypeLabel(other.type);
                horizontalTargetAnchor = target.anchor;
            }

            const bottomDelta = Math.abs(currentBottom - targetY);
            if (bottomDelta < bestYDelta && bottomDelta <= threshold) {
                bestYDelta = bottomDelta;
                snappedY = targetY - height;
                horizontalGuide = targetY;
                horizontalLabel = '下';
                horizontalSource = getNodeTypeLabel(other.type);
                horizontalTargetAnchor = target.anchor;
            }
        });
    });

    return {
        x: snappedX,
        y: snappedY,
        vertical: verticalGuide,
        horizontal: horizontalGuide,
        verticalLabel,
        horizontalLabel,
        verticalSource,
        horizontalSource,
        verticalTargetAnchor,
        horizontalTargetAnchor,
    };
}
