import type { CanvasItem, Point } from '@/types';

const PORT_CENTER_OFFSET = 18;

export const getOutputPortPosition = (node: CanvasItem): Point => ({
  x: node.x + node.width + PORT_CENTER_OFFSET,
  y: node.y + node.height / 2,
});

export const getInputPortY = (node: CanvasItem, _portName: string): number => {
  return node.y + node.height / 2;
};

export const getInputPortPosition = (node: CanvasItem, portName: string): Point => ({
  x: node.x - PORT_CENTER_OFFSET,
  y: getInputPortY(node, portName),
});
