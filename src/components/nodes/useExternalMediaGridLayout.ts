import { useEffect, useMemo, useState, type RefObject } from 'react';

type GridSide = 'left' | 'right';

interface UseExternalMediaGridLayoutInput {
  showExternalGrid: boolean;
  expandedGridCount: number;
  frameRef: RefObject<HTMLDivElement | null>;
}

interface UseExternalMediaGridLayoutResult {
  externalGridSide: GridSide;
  externalGridWidth: number | null;
  isExternalGridCompact: boolean;
  externalGridClassName: string;
}

const resolveGridClassName = (expandedGridCount: number, isCompact: boolean): string => {
  if (expandedGridCount === 2) {
    return isCompact ? 'media-grid media-grid-2-compact compact' : 'media-grid media-grid-2';
  }
  if (expandedGridCount === 3) {
    return isCompact ? 'media-grid media-grid-4-compact compact' : 'media-grid media-grid-3';
  }
  return isCompact ? 'media-grid media-grid-4-compact compact' : 'media-grid media-grid-4';
};

export const useExternalMediaGridLayout = ({
  showExternalGrid,
  expandedGridCount,
  frameRef,
}: UseExternalMediaGridLayoutInput): UseExternalMediaGridLayoutResult => {
  const [externalGridSide, setExternalGridSide] = useState<GridSide>('right');
  const [externalGridWidth, setExternalGridWidth] = useState<number | null>(null);

  useEffect(() => {
    if (!showExternalGrid) {
      setExternalGridSide('right');
      setExternalGridWidth(null);
      return;
    }

    const updateExternalGridLayout = () => {
      const frame = frameRef.current;
      if (!frame) return;

      const rect = frame.getBoundingClientRect();
      const gap = 12;
      const viewportPadding = 16;
      const rightSpace = Math.max(0, window.innerWidth - rect.right - gap - viewportPadding);
      const leftSpace = Math.max(0, rect.left - gap - viewportPadding);
      const preferredWidth = rect.width;
      const nextSide = rightSpace >= preferredWidth || rightSpace >= leftSpace ? 'right' : 'left';
      const availableWidth = nextSide === 'right' ? rightSpace : leftSpace;
      const nextWidth = Math.max(160, Math.min(preferredWidth, availableWidth || preferredWidth));

      setExternalGridSide(nextSide);
      setExternalGridWidth(nextWidth);
    };

    const raf = window.requestAnimationFrame(updateExternalGridLayout);
    window.addEventListener('resize', updateExternalGridLayout);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateExternalGridLayout);
    };
  }, [showExternalGrid, frameRef]);

  const isExternalGridCompact = !!externalGridWidth && externalGridWidth < 300;
  const externalGridClassName = useMemo(
    () => resolveGridClassName(expandedGridCount, isExternalGridCompact),
    [expandedGridCount, isExternalGridCompact]
  );

  return {
    externalGridSide,
    externalGridWidth,
    isExternalGridCompact,
    externalGridClassName,
  };
};
