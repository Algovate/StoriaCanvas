import { useCallback, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CanvasItem, Connection } from '@/types';

export interface CanvasSnapshot {
  items: CanvasItem[];
  connections: Connection[];
}

interface UseCanvasHistoryParams {
  items: CanvasItem[];
  connections: Connection[];
  setItems: Dispatch<SetStateAction<CanvasItem[]>>;
  setConnections: Dispatch<SetStateAction<Connection[]>>;
  onItemsChange?: (items: CanvasItem[]) => void;
  onConnectionsChange?: (connections: Connection[]) => void;
  onAfterRestore?: () => void;
  maxHistorySize?: number;
}

export const useCanvasHistory = ({
  items,
  connections,
  setItems,
  setConnections,
  onItemsChange,
  onConnectionsChange,
  onAfterRestore,
  maxHistorySize = 80,
}: UseCanvasHistoryParams) => {
  const historyPastRef = useRef<CanvasSnapshot[]>([]);
  const historyFutureRef = useRef<CanvasSnapshot[]>([]);
  const [historyStats, setHistoryStats] = useState({ past: 0, future: 0 });

  const cloneSnapshot = useCallback((snapshot: CanvasSnapshot): CanvasSnapshot => (
    JSON.parse(JSON.stringify(snapshot))
  ), []);

  const syncHistoryStats = useCallback(() => {
    setHistoryStats({
      past: historyPastRef.current.length,
      future: historyFutureRef.current.length,
    });
  }, []);

  const currentSnapshot = useCallback((): CanvasSnapshot => ({
    items,
    connections,
  }), [items, connections]);

  const pushHistorySnapshot = useCallback((snapshot: CanvasSnapshot) => {
    const cloned = cloneSnapshot(snapshot);
    historyPastRef.current.push(cloned);
    if (historyPastRef.current.length > maxHistorySize) {
      historyPastRef.current.shift();
    }
    historyFutureRef.current = [];
    syncHistoryStats();
  }, [cloneSnapshot, maxHistorySize, syncHistoryStats]);

  const pushHistory = useCallback(() => {
    pushHistorySnapshot(currentSnapshot());
  }, [currentSnapshot, pushHistorySnapshot]);

  const restoreSnapshot = useCallback((snapshot: CanvasSnapshot) => {
    const cloned = cloneSnapshot(snapshot);
    setItems(cloned.items);
    setConnections(cloned.connections);
    onItemsChange?.(cloned.items);
    onConnectionsChange?.(cloned.connections);
    onAfterRestore?.();
  }, [cloneSnapshot, onConnectionsChange, onItemsChange, onAfterRestore, setConnections, setItems]);

  const undo = useCallback(() => {
    const previous = historyPastRef.current.pop();
    if (!previous) return;
    historyFutureRef.current.push(cloneSnapshot(currentSnapshot()));
    restoreSnapshot(previous);
    syncHistoryStats();
  }, [cloneSnapshot, currentSnapshot, restoreSnapshot, syncHistoryStats]);

  const redo = useCallback(() => {
    const next = historyFutureRef.current.pop();
    if (!next) return;
    historyPastRef.current.push(cloneSnapshot(currentSnapshot()));
    restoreSnapshot(next);
    syncHistoryStats();
  }, [cloneSnapshot, currentSnapshot, restoreSnapshot, syncHistoryStats]);

  return {
    historyStats,
    cloneSnapshot,
    currentSnapshot,
    pushHistorySnapshot,
    pushHistory,
    undo,
    redo,
  };
};
