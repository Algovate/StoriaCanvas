import React from 'react';
import { SlashCommand } from '@/hooks/nodes/slashCommands';
import './SlashCommandMenu.css';

interface SlashCommandMenuProps {
  items: SlashCommand[];
  selectedIndex: number;
  onSelect: (command: SlashCommand) => void;
  onMouseEnter: (index: number) => void;
}

export const SlashCommandMenu: React.FC<SlashCommandMenuProps> = ({
  items,
  selectedIndex,
  onSelect,
  onMouseEnter,
}) => {
  if (items.length === 0) return (
    <div className="slash-command-empty">No commands found</div>
  );

  return (
    <div className="slash-command-list">
      {items.map((item, i) => (
        <div
          key={item.id}
          className={`slash-command-item ${i === selectedIndex ? 'selected' : ''}`}
          onClick={() => onSelect(item)}
          onMouseEnter={() => onMouseEnter(i)}
        >
          <div className="slash-command-icon">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M4 12L12 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <div className="slash-command-info">
            <div className="slash-command-label">{item.label}</div>
            {item.description && <div className="slash-command-desc">{item.description}</div>}
          </div>
          {item.children && <div className="slash-command-chevron">›</div>}
        </div>
      ))}
    </div>
  );
};
