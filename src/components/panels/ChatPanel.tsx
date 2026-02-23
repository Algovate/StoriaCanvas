import React from 'react';
import { CanvasItem } from '@/types';
import { useChatLogic } from '@/hooks/generation/useChatLogic';
import { ChatMessageItem } from '@/components/chat/ChatMessageItem';
import { ChatModeSelector } from '@/components/chat/ChatModeSelector';
import './ChatPanel.css';

interface ChatPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onCreateNode?: (node: CanvasItem) => void;
    viewportCenter?: { x: number; y: number };
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ isOpen, onClose, onCreateNode, viewportCenter }) => {
    const {
        messages,
        input,
        setInput,
        mode,
        setMode,
        isLoading,
        sendMessage,
        clearHistory,
        messagesEndRef,
        textareaRef
    } = useChatLogic();

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="chat-panel-overlay">
            <div className="chat-panel">
                {/* Header */}
                <header className="chat-panel-header">
                    <h2>Storia Copilot</h2>
                    <div className="chat-panel-header-actions">
                        <button className="chat-header-btn" title="New Chat" onClick={clearHistory}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                        </button>
                        <button className="chat-header-btn" title="History">
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 8V4M8 8H11M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                        </button>
                        <button className="chat-header-btn" title="Close" onClick={onClose}>
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 12L12 4M4 4L12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                        </button>
                    </div>
                </header>

                {/* Messages */}
                <div className="chat-messages">
                    {messages.map((msg) => (
                        <ChatMessageItem
                            key={msg.id}
                            message={msg}
                            onCreateNode={onCreateNode}
                            viewportCenter={viewportCenter}
                        />
                    ))}
                    {isLoading && (
                        <div className="chat-message assistant">
                            <div className="chat-message-content">
                                <span className="typing-dot">.</span><span className="typing-dot">.</span><span className="typing-dot">.</span>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="chat-input-area">
                    <ChatModeSelector
                        currentMode={mode}
                        onModeChange={setMode}
                    />

                    <div className="chat-input-wrapper">
                        <textarea
                            ref={textareaRef}
                            className="chat-input"
                            placeholder="Share your creative ideas, and I'll translate them..."
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                        />
                        <button
                            className="chat-send-btn"
                            disabled={!input.trim() || isLoading}
                            onClick={sendMessage}
                        >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M8 2V14M8 2L3 7M8 2L13 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
