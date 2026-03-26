/**
 * 印章编辑器撤销/重做与状态（参考 fuzzy-link-maker）
 */
import { useCallback, useRef, useState } from 'react';
import type { Layer } from '../types';

export interface HistoryState {
  layers: Layer[];
  inkColor: string;
  selectedId: number | null;
}

const MAX_HISTORY = 50;

export function useHistory(initial: HistoryState) {
  const [state, setState] = useState<HistoryState>(initial);
  const pastRef = useRef<HistoryState[]>([]);
  const futureRef = useRef<HistoryState[]>([]);

  const push = useCallback((next: Partial<HistoryState>) => {
    setState((prev) => {
      pastRef.current = [...pastRef.current.slice(-(MAX_HISTORY - 1)), prev];
      futureRef.current = [];
      return { ...prev, ...next };
    });
  }, []);

  const undo = useCallback(() => {
    setState((prev) => {
      if (pastRef.current.length === 0) return prev;
      const previous = pastRef.current[pastRef.current.length - 1];
      pastRef.current = pastRef.current.slice(0, -1);
      futureRef.current = [...futureRef.current, prev];
      return previous;
    });
  }, []);

  const redo = useCallback(() => {
    setState((prev) => {
      if (futureRef.current.length === 0) return prev;
      const next = futureRef.current[futureRef.current.length - 1];
      futureRef.current = futureRef.current.slice(0, -1);
      pastRef.current = [...pastRef.current, prev];
      return next;
    });
  }, []);

  const canUndo = pastRef.current.length > 0;
  const canRedo = futureRef.current.length > 0;

  return { state, push, undo, redo, canUndo, canRedo, setState };
}
