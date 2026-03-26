import { useState, useMemo, useCallback, RefObject } from 'react';
import { getCaretCoordinates } from '@/lib/utils/caretCoordinates';

export interface MentionItem {
  id: string;
  url?: string;
  type: 'image' | 'video' | 'audio';
  index: number;
}

export interface UseReferenceMentionProps {
  prompt: string;
  setPrompt: (prompt: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  inputImages?: Array<{ id: string; url: string }>;
  inputVideoUrl?: string;
  inputAudioUrl?: string;
}

export function useReferenceMention({
  prompt,
  setPrompt,
  textareaRef,
  inputImages = [],
  inputVideoUrl,
  inputAudioUrl,
}: UseReferenceMentionProps) {
  const [mentionMenu, setMentionMenu] = useState<{
    open: boolean;
    position: { top: number; left: number };
    selectedIndex: number;
    startIndex: number;
  }>({
    open: false,
    position: { top: 0, left: 0 },
    selectedIndex: 0,
    startIndex: -1,
  });

  const mentionItems = useMemo(() => {
    const items: MentionItem[] = [];
    let idx = 1;
    if (inputVideoUrl) items.push({ id: 'ref-video', url: inputVideoUrl, type: 'video', index: idx++ });
    if (inputAudioUrl) items.push({ id: 'ref-audio', url: undefined, type: 'audio', index: idx++ });
    inputImages?.forEach((img) => {
      items.push({ id: img.id, url: img.url, type: 'image', index: idx++ });
    });
    return items;
  }, [inputImages, inputVideoUrl, inputAudioUrl]);

  const handleSelectMention = useCallback((index: number) => {
    const tag = `@图${index} `;
    const selectionStart = textareaRef.current?.selectionStart || (mentionMenu.startIndex + 1);
    
    const before = prompt.substring(0, mentionMenu.startIndex);
    const after = prompt.substring(selectionStart);
    const nextPrompt = before + tag + after;
    
    setPrompt(nextPrompt);
    setMentionMenu(prev => ({ ...prev, open: false }));

    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        const nextPos = mentionMenu.startIndex + tag.length;
        textareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    }, 0);
  }, [prompt, setPrompt, textareaRef, mentionMenu.startIndex]);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Always stop propagation to prevent canvas from deleting the node on Backspace/Delete
    e.stopPropagation();

    if (mentionMenu.open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionMenu(prev => ({ ...prev, selectedIndex: (prev.selectedIndex + 1) % mentionItems.length }));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionMenu(prev => ({ ...prev, selectedIndex: (prev.selectedIndex - 1 + mentionItems.length) % mentionItems.length }));
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const selected = mentionItems[mentionMenu.selectedIndex];
        if (selected) {
          handleSelectMention(selected.index);
        }
      } else if (e.key === 'Escape') {
        setMentionMenu(prev => ({ ...prev, open: false }));
      }
    }
  }, [mentionMenu.open, mentionMenu.selectedIndex, mentionItems, handleSelectMention]);

  const onChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    const selectionStart = e.target.selectionStart;
    
    const lastChar = value.substring(selectionStart - 1, selectionStart);
    if (lastChar === '@') {
      const caretCoords = getCaretCoordinates(e.target, selectionStart);
      const menuHeight = 240;
      const menuWidth = 180;
      
      const spaceBelow = window.innerHeight - caretCoords.top - 20;
      let top = caretCoords.top + 20;
      if (spaceBelow < menuHeight && caretCoords.top > menuHeight) {
        top = caretCoords.top - menuHeight - 10;
      }

      let left = caretCoords.left;
      if (left + menuWidth > window.innerWidth) {
        left = window.innerWidth - menuWidth - 20;
      }

      setMentionMenu({
        open: true,
        position: { top, left: Math.max(10, left) },
        selectedIndex: 0,
        startIndex: selectionStart - 1,
      });
    } else if (mentionMenu.open) {
      if (lastChar === ' ' || selectionStart <= mentionMenu.startIndex) {
        setMentionMenu(prev => ({ ...prev, open: false }));
      }
    }
  }, [mentionMenu.open, mentionMenu.startIndex]);

  return {
    mentionMenu,
    mentionItems,
    handleSelectMention,
    onKeyDown,
    onChange,
    setMentionMenu,
  };
}
