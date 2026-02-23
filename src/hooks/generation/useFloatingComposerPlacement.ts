import { useLayoutEffect, useRef, useState } from 'react';

type Placement = 'below' | 'above';

interface UseFloatingComposerPlacementOptions {
  isActive: boolean;
  deps?: unknown[];
  gap?: number;
  margin?: number;
  fallbackHeight?: number;
}

export function useFloatingComposerPlacement({
  isActive,
  deps = [],
  gap = 18,
  margin = 12,
  fallbackHeight = 300,
}: UseFloatingComposerPlacementOptions) {
  const [placement, setPlacement] = useState<Placement>('below');
  const nodeRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!isActive) return;

    const measurePlacement = () => {
      const nodeEl = nodeRef.current;
      const composerEl = composerRef.current;
      if (!nodeEl || !composerEl) return;

      const nodeRect = nodeEl.getBoundingClientRect();
      const composerHeight = composerEl.offsetHeight || fallbackHeight;
      const spaceBelow = window.innerHeight - nodeRect.bottom - margin;
      const spaceAbove = nodeRect.top - margin;

      if (spaceBelow >= composerHeight + gap) {
        setPlacement('below');
      } else if (spaceAbove >= composerHeight + gap) {
        setPlacement('above');
      } else {
        setPlacement(spaceBelow >= spaceAbove ? 'below' : 'above');
      }
    };

    measurePlacement();
    window.addEventListener('resize', measurePlacement);
    window.addEventListener('scroll', measurePlacement, true);
    return () => {
      window.removeEventListener('resize', measurePlacement);
      window.removeEventListener('scroll', measurePlacement, true);
    };
  }, [isActive, gap, margin, fallbackHeight, ...deps]);

  return {
    placement,
    nodeRef,
    composerRef,
  };
}

