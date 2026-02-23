import React, { memo, useState } from 'react';
import { CharacterItem } from '../../types';
import './CharacterNode.css';

interface CharacterNodeProps {
    item: CharacterItem;
    isSelected?: boolean;
}

export const CharacterNode: React.FC<CharacterNodeProps> = memo(({ item, isSelected }) => {
    const [showInfo, setShowInfo] = useState(true);

    return (
        <div className={`character-node ${isSelected ? 'selected' : ''}`}>
            {/* Full Size Image Background */}
            <div className="character-node-image">
                {item.avatarUrl ? (
                    <img src={item.avatarUrl} alt={item.name} draggable={false} />
                ) : (
                    <div className="character-node-image-placeholder">
                        {item.name.charAt(0).toUpperCase()}
                    </div>
                )}
            </div>

            {/* Info Toggle Button */}
            <button
                className="character-node-info-toggle"
                onMouseDown={(e) => e.stopPropagation()} // Prevent node selection/drag when clicking button
                onClick={() => setShowInfo(!showInfo)}
                title={showInfo ? "Hide Info" : "Show Info"}
            >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {showInfo ? (
                        <>
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                        </>
                    ) : (
                        <>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                        </>
                    )}
                </svg>
            </button>

            {/* Floating Overlay for Text */}
            {showInfo && (
                <div className="character-node-overlay">
                    <div className="character-node-header">
                        <span className="character-node-name">{item.name}</span>
                        {item.role && <span className="character-node-role">{item.role}</span>}
                    </div>

                    {item.description && (
                        <div className="character-node-description">{item.description}</div>
                    )}

                    {item.tags && item.tags.length > 0 && (
                        <div className="character-node-tags">
                            {item.tags.slice(0, 3).map((tag, index) => (
                                <span key={index} className="character-node-tag">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
});
