import { CanvasItem, Point } from '@/types';

const PORT_CENTER_OFFSET = 18;

export const getOutputPortPosition = (node: CanvasItem): Point => ({
  x: node.x + node.width + PORT_CENTER_OFFSET,
  y: node.y + node.height / 2,
});

export const getInputPortY = (node: CanvasItem, portName: string): number => {
  if (node.type === 'video-gen') {
    // Single input port is centered
    if (portName === 'input') return node.y + node.height / 2;
    // Legacy ports support (optional, can remove if we are sure no old nodes use them, but safer to keep for now or just default to center)
    return node.y + node.height / 2;
  }
  return node.y + node.height / 2;
};

export const getInputPortPosition = (node: CanvasItem, portName: string): Point => ({
  x: node.x - PORT_CENTER_OFFSET,
  y: getInputPortY(node, portName),
});
