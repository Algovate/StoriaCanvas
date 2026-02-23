import React, { useState } from 'react';
import { GenerationHistoryItem } from '@/hooks/generation/useGenerationHistory';
import './AssetCard.css'; // Reusing shared styles

export interface HistoryCardProps {
    item: GenerationHistoryItem;
    onApply: (item: GenerationHistoryItem) => void;
    onDelete: (id: string) => void;
    onSaveAsAsset: (item: GenerationHistoryItem) => void;
}

export const HistoryCard: React.FC<HistoryCardProps> = ({ item, onApply, onDelete, onSaveAsAsset }) => {
    const [coverBroken, setCoverBroken] = useState(false);

    const renderPreview = () => {
        if (coverBroken || !item.resultUrl) {
            return (
                <div className="asset-card-cover-fallback">
                    <span>
                        {item.type === 'text-gen' ? 'Text' : 'Preview Unavailable'}
                    </span>
                </div>
            );
        }

        if (item.type === 'video-gen') {
            return (
                <video
                    src={item.resultUrl}
                    className="asset-card-cover asset-card-cover-video"
                    muted
                    autoPlay
                    loop
                    playsInline
                    onError={() => setCoverBroken(true)}
                />
            );
        }

        return (
            <img
                src={item.thumbnail || item.resultUrl}
                alt="history-item"
                className="asset-card-cover"
                onError={() => setCoverBroken(true)}
            />
        );
    };

    return (
        <article className="asset-card">
            <div className="asset-card-cover-wrap">
                {renderPreview()}

                <div className="asset-card-actions-overlay">
                    <button
                        className="asset-card-action-btn"
                        onClick={(e) => {
                            e.stopPropagation();
                            onApply(item);
                        }}
                        title="Add to Canvas"
                    >
                        Apply
                    </button>
                    <button
                        className="asset-card-action-btn secondary"
                        onClick={(e) => {
                            e.stopPropagation();
                            onSaveAsAsset(item);
                        }}
                        title="Save as Asset"
                    >
                        Save
                    </button>
                </div>

                <button
                    className="asset-card-delete-fab"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item.id);
                    }}
                    title="Delete from history"
                >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M4 5H12M6 5V4H10V5M11.2 5V12.2C11.2 12.64 10.84 13 10.4 13H5.6C5.16 13 4.8 12.64 4.8 12.2V5H11.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
            </div>
            <h3 title={item.prompt}>{item.prompt || (item.content ? item.content.slice(0, 50) : 'Untitled History')}</h3>
            <p>{new Date(item.timestamp).toLocaleString()}</p>
        </article>
    );
};
