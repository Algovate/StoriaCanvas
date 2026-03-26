import React, { useState, useMemo, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { TriggerState, TriggerType } from '@/hooks/nodes/useInputTriggers';
import { MentionItem } from '@/hooks/nodes/useReferenceMention';
import { SlashCommand, BASE_SLASH_COMMANDS } from '@/hooks/nodes/slashCommands';
import { ReferenceMentionMenu } from './ReferenceMentionMenu';
import { SlashCommandMenu } from './SlashCommandMenu';
import './TriggerMenu.css';

interface TriggerMenuProps {
  state: TriggerState;
  mentionItems: MentionItem[];
  onSelectMention: (index: number) => void;
  onSelectCommand: (command: SlashCommand) => void;
  onClose: () => void;
}

export const TriggerMenu: React.FC<TriggerMenuProps> = ({
  state,
  mentionItems,
  onSelectMention,
  onSelectCommand,
  onClose,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCommands, setActiveCommands] = useState<SlashCommand[]>(BASE_SLASH_COMMANDS);
  const [commandPath, setCommandPath] = useState<SlashCommand[]>([]);

  const filteredMentions = useMemo(() => {
    if (state.type !== '@') return [];
    if (!state.query) return mentionItems;
    const q = state.query.toLowerCase();
    return mentionItems.filter(item => 
      item.id.toLowerCase().includes(q) || 
      `图${item.index}`.includes(q)
    );
  }, [state.type, state.query, mentionItems]);

  const filteredCommands = useMemo(() => {
    if (state.type !== '/') return [];
    const currentList = commandPath.length > 0 
      ? commandPath[commandPath.length - 1].children || [] 
      : BASE_SLASH_COMMANDS;
    
    if (!state.query) return currentList;
    const q = state.query.toLowerCase();
    return currentList.filter(cmd => 
      cmd.label.toLowerCase().includes(q) || 
      cmd.id.toLowerCase().includes(q)
    );
  }, [state.type, state.query, commandPath]);

  // Reset selection on query change
  useEffect(() => {
    setSelectedIndex(0);
  }, [state.query, commandPath]);

  // Handle Keyboard Navigation (passed from parent or handled here via global listener)
  // For now, we'll let the parent pass key events or we can use a dedicated useEffect here.
  useEffect(() => {
    if (!state.type) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const itemsCount = state.type === '@' ? filteredMentions.length : filteredCommands.length;
      if (itemsCount === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % itemsCount);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + itemsCount) % itemsCount);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        if (state.type === '@') {
          const item = filteredMentions[selectedIndex];
          if (item) onSelectMention(item.index);
        } else {
          const cmd = filteredCommands[selectedIndex];
          if (cmd) {
            if (cmd.children) {
              setCommandPath(prev => [...prev, cmd]);
            } else {
              onSelectCommand(cmd);
            }
          }
        }
      } else if (e.key === 'Backspace' && state.type === '/' && !state.query && commandPath.length > 0) {
        e.preventDefault();
        setCommandPath(prev => prev.slice(0, -1));
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [state.type, state.query, filteredMentions, filteredCommands, selectedIndex, onSelectMention, onSelectCommand, commandPath]);

  if (!state.type) return null;

  return ReactDOM.createPortal(
    <>
      <div className="trigger-menu-overlay" onClick={onClose} />
      <div 
        className="trigger-menu-container"
        style={{ top: state.position.top, left: state.position.left }}
        onMouseDown={(e) => e.preventDefault()}
      >
        {state.type === '@' ? (
          <div className="trigger-menu-content">
             <div className="trigger-menu-header">选择参考素材</div>
             <div className="reference-mention-list">
                {filteredMentions.map((item, i) => (
                    <div
                        key={item.id}
                        className={`reference-mention-item ${i === selectedIndex ? 'selected' : ''}`}
                        onClick={() => onSelectMention(item.index)}
                    >
                        <div className="reference-mention-thumb">
                            {item.type === 'video' ? (
                                <video src={item.url} muted />
                            ) : item.type === 'audio' ? (
                                <div className="reference-mention-audio-icon">♪</div>
                            ) : (
                                <img src={item.url} alt="" />
                            )}
                        </div>
                        <div className="reference-mention-info">
                            <span className="reference-mention-tag">@图{item.index}</span>
                            <span className="reference-mention-type">
                                {item.type === 'video' ? '视频' : item.type === 'audio' ? '音频' : '图像'}
                            </span>
                        </div>
                    </div>
                ))}
             </div>
          </div>
        ) : (
          <div className="trigger-menu-content">
             <div className="trigger-menu-header">
                {commandPath.length > 0 && (
                    <button className="trigger-menu-back" onClick={() => setCommandPath(prev => prev.slice(0, -1))}>
                        ‹
                    </button>
                )}
                {commandPath.length > 0 ? commandPath[commandPath.length-1].label : 'Slash Commands'}
             </div>
             <SlashCommandMenu 
                items={filteredCommands} 
                selectedIndex={selectedIndex}
                onSelect={(cmd) => {
                    if (cmd.children) {
                        setCommandPath(prev => [...prev, cmd]);
                    } else {
                        onSelectCommand(cmd);
                    }
                }}
                onMouseEnter={setSelectedIndex}
             />
          </div>
        )}
      </div>
    </>
    , document.body
  );
};
