import React from 'react';
import { ChatMessage } from '../../types/chat';
import { CanvasItem } from '../../types';
import { StoryboardCard } from './StoryboardCard';

interface ChatMessageItemProps {
    message: ChatMessage;
    onCreateNode?: (node: CanvasItem) => void;
    viewportCenter?: { x: number; y: number };
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ message, onCreateNode, viewportCenter }) => {
    return (
        <div className={`chat-message ${message.role}`}>
            <div className="chat-message-content">
                {message.content}
                {message.data && message.mode === 'storyboard-planning' && (
                    <StoryboardCard
                        data={message.data}
                        onCreateNode={onCreateNode}
                        viewportCenter={viewportCenter}
                    />
                )}
            </div>
        </div>
    );
};
