import { useState, useCallback, RefObject } from 'react';
import { getCaretCoordinates } from '@/lib/utils/caretCoordinates';

export type TriggerType = '@' | '/';

export interface TriggerState {
  type: TriggerType | null;
  query: string;
  position: { top: number; left: number };
  startIndex: number;
}

export interface UseInputTriggersProps {
  prompt: string;
  setPrompt: (prompt: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export function useInputTriggers({
  prompt,
  setPrompt,
  textareaRef,
}: UseInputTriggersProps) {
  const [triggerState, setTriggerState] = useState<TriggerState>({
    type: null,
    query: '',
    position: { top: 0, left: 0 },
    startIndex: -1,
  });

  const closeTrigger = useCallback(() => {
    setTriggerState(prev => ({ ...prev, type: null, query: '' }));
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Always stop propagation to prevent canvas from deleting the node on Backspace/Delete
    e.stopPropagation();

    if (e.key === 'Escape') {
      closeTrigger();
    }
  }, [closeTrigger]);

  const onChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const selectionStart = e.target.selectionStart;
    
    setPrompt(value);

    // Detect new trigger
    const lastChar = value.substring(selectionStart - 1, selectionStart);
    if (lastChar === '@' || lastChar === '/') {
      const caretCoords = getCaretCoordinates(e.target, selectionStart);
      const menuHeight = 240;
      const menuWidth = 220;

      const spaceBelow = window.innerHeight - caretCoords.top - 20;
      let top = caretCoords.top + 20;
      if (spaceBelow < menuHeight && caretCoords.top > menuHeight) {
        top = caretCoords.top - menuHeight - 10;
      }

      let left = caretCoords.left;
      if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 20;
      }

      setTriggerState({
        type: lastChar as TriggerType,
        query: '',
        position: { top, left: Math.max(10, left) },
        startIndex: selectionStart - 1,
      });
      return;
    }

    // Handle existing trigger query update
    if (triggerState.type) {
      if (selectionStart <= triggerState.startIndex) {
        closeTrigger();
      } else {
        const query = value.substring(triggerState.startIndex + 1, selectionStart);
        if (query.includes(' ') || query.includes('\n')) {
          closeTrigger();
        } else {
          setTriggerState(prev => ({ ...prev, query }));
        }
      }
    }
  }, [triggerState.type, triggerState.startIndex, closeTrigger, setPrompt]);

  const applySelection = useCallback((text: string, executeAction?: () => void) => {
    const selectionStart = textareaRef.current?.selectionStart || (triggerState.startIndex + 1);
    
    const before = prompt.substring(0, triggerState.startIndex);
    const after = prompt.substring(selectionStart);
    const nextPrompt = before + text + after;
    
    setPrompt(nextPrompt);
    closeTrigger();

    if (executeAction) {
      executeAction();
    }

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const nextPos = triggerState.startIndex + text.length;
        textareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    }, 0);
  }, [prompt, setPrompt, textareaRef, triggerState.startIndex, closeTrigger]);

  return {
    triggerState,
    setTriggerState,
    closeTrigger,
    onKeyDown,
    onChange,
    applySelection,
  };
}
