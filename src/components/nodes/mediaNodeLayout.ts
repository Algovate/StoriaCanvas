export type Size2D = { width: number; height: number };
export type AspectFitAxis = 'auto' | 'width' | 'height';

interface ComputeAutoResizeInput {
  nodeWidth: number;
  nodeHeight: number;
  frameWidth: number;
  frameHeight: number;
  aspectRatio: number;
  preferredAxis?: AspectFitAxis;
  minNodeWidth?: number;
  minNodeHeight?: number;
}

export const computeBestAspectFitNodeSize = ({
  nodeWidth,
  nodeHeight,
  frameWidth,
  frameHeight,
  aspectRatio,
  preferredAxis = 'auto',
  minNodeWidth = 220,
  minNodeHeight = 200,
}: ComputeAutoResizeInput): Size2D => {
  const chromeHeight = Math.max(0, nodeHeight - frameHeight);
  const chromeWidth = Math.max(0, nodeWidth - frameWidth);

  const nextNodeHeightByWidth = Math.max(
    minNodeHeight,
    Math.round(frameWidth / aspectRatio + chromeHeight)
  );
  const nextNodeWidthByHeight = Math.max(
    minNodeWidth,
    Math.round(frameHeight * aspectRatio + chromeWidth)
  );

  const useWidthUpdate =
    preferredAxis === 'width'
      ? false
      : preferredAxis === 'height'
        ? true
        : Math.abs(nextNodeWidthByHeight - nodeWidth) < Math.abs(nextNodeHeightByWidth - nodeHeight);
  return {
    width: useWidthUpdate ? nextNodeWidthByHeight : nodeWidth,
    height: useWidthUpdate ? nodeHeight : nextNodeHeightByWidth,
  };
};
