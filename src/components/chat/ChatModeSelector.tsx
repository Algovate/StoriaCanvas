import React, { useState } from 'react';
import { ChatMode } from '../../types/chat';

interface ChatModeSelectorProps {
    currentMode: ChatMode;
    onModeChange: (mode: ChatMode) => void;
}

const MODES: { key: ChatMode; label: string; icon: React.ReactNode; estimate?: string }[] = [
    {
        key: 'storyboard-planning',
        label: 'Storyboard Planning',
        estimate: '1min',
        icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M2 3H14V13H2V3Z" stroke="currentColor" strokeWidth="1.2" /><path d="M5 3V13M11 3V13M2 6.33H14M2 9.66H14" stroke="currentColor" strokeWidth="1.2" /></svg>
    },
    {
        key: 'mood-board',
        label: 'Mood Board',
        estimate: '30s',
        icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" /><rect x="9" y="2" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" /><rect x="2" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" /><rect x="9" y="9" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1.2" /></svg>
    },
    {
        key: 'inspiration',
        label: 'Find inspiration',
        icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" /><path d="M8 4V8L11 10" stroke="currentColor" strokeWidth="1.2" /></svg>
    },
    {
        key: 'chat',
        label: 'Chat Mode',
        icon: <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 13.5L11 10.5H4C2.89543 10.5 2 9.60457 2 8.5V4.5C2 3.39543 2.89543 2.5 4 2.5H12C13.1046 2.5 14 3.39543 14 4.5V13.5Z" stroke="currentColor" strokeWidth="1.2" /></svg>
    },
];

export const ChatModeSelector: React.FC<ChatModeSelectorProps> = ({ currentMode, onModeChange }) => {
    const [isOpen, setIsOpen] = useState(false);

    const currentModeData = MODES.find(m => m.key === currentMode);

    return (
        <div className="mode-selector">
            <button
                className="mode-selector-btn"
                onClick={() => setIsOpen(!isOpen)}
            >
                {currentModeData?.icon}
                <span>{currentModeData?.label}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ marginLeft: 4, transform: isOpen ? 'rotate(180deg)' : 'none' }}>
                    <path d="M3 4.5L6 7.5L9 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {isOpen && (
                <div className="mode-dropdown">
                    {MODES.map((option) => (
                        <button
                            key={option.key}
                            className={`mode-option ${currentMode === option.key ? 'active' : ''}`}
                            onClick={() => {
                                onModeChange(option.key);
                                setIsOpen(false);
                            }}
                        >
                            <div className="mode-info">
                                {option.icon}
                                <span>{option.label}</span>
                            </div>
                            {option.estimate && (
                                <span className="mode-estimate">{option.estimate}</span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
