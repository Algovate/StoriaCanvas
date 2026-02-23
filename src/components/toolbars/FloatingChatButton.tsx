import React from 'react';
import './FloatingChatButton.css';

interface FloatingChatButtonProps {
    onClick: () => void;
    title?: string;
    tooltip?: string;
}

export const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({
    onClick,
    title = "Storia Copilot",
    tooltip = "Chat with Agent"
}) => {
    return (
        <button
            className="floating-chat-btn"
            onClick={onClick}
            title={title}
        >
            <span className="floating-chat-btn-tooltip">{tooltip}</span>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="white" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </button>
    );
};
