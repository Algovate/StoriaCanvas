import React, { useMemo, useState } from 'react';
import { useGenerationHistory, GenerationHistoryItem } from '@/hooks/generation/useGenerationHistory';
import { HistoryCard } from '@/components/cards/HistoryCard';
import './HistoryPanel.css';
import { LibraryAsset } from '@/types/assets';

interface HistoryPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onUseAsset: (asset: LibraryAsset) => void;
    onSaveHistoryAsAsset?: (item: GenerationHistoryItem) => void;
}

type HistoryTab = 'image' | 'video';

const formatDateGroup = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === now.toDateString()) {
        return 'Today';
    }
    if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    }
    return date.toLocaleDateString('en-CA'); // YYYY-MM-DD
};

import { Panel } from '@/components/common/Panel';

// ... (imports remain)

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
    isOpen,
    onClose,
    onUseAsset,
    onSaveHistoryAsAsset,
}) => {
    const [activeTab, setActiveTab] = useState<HistoryTab>('image');
    const { historyItems, deleteHistoryItem } = useGenerationHistory();

    // Escape listener removed (handled by Panel)

    const filteredItems = useMemo(() => {
        return historyItems.filter(item => {
            if (activeTab === 'image') {
                return item.type === 'image-gen';
            } else {
                return item.type === 'video-gen';
            }
        }).sort((a, b) => b.timestamp - a.timestamp);
    }, [historyItems, activeTab]);

    const groupedItems = useMemo(() => {
        const groups: Record<string, GenerationHistoryItem[]> = {};
        filteredItems.forEach(item => {
            const dateKey = formatDateGroup(item.timestamp);
            if (!groups[dateKey]) {
                groups[dateKey] = [];
            }
            groups[dateKey].push(item);
        });
        return groups;
    }, [filteredItems]);

    return (
        <Panel
            isOpen={isOpen}
            onClose={onClose}
            className="history-panel"
            headerContent={
                <>
                    <button
                        className={`history-panel-tab ${activeTab === 'image' ? 'active' : ''}`}
                        onClick={() => setActiveTab('image')}
                    >
                        Image History ({historyItems.filter(i => i.type === 'image-gen').length})
                    </button>
                    <button
                        className={`history-panel-tab ${activeTab === 'video' ? 'active' : ''}`}
                        onClick={() => setActiveTab('video')}
                    >
                        Video History ({historyItems.filter(i => i.type === 'video-gen').length})
                    </button>
                </>
            }
        >

            <div className="history-panel-content">
                {Object.keys(groupedItems).length === 0 ? (
                    <div className="history-empty">No history items found</div>
                ) : (
                    Object.entries(groupedItems).map(([dateLabel, items]) => (
                        <div key={dateLabel} className="history-group">
                            <div className="history-group-title">{dateLabel}</div>
                            <div className="history-grid">
                                {items.map(item => (
                                    <HistoryCard
                                        key={item.id}
                                        item={item}
                                        onApply={(h) => {
                                            const tempAsset: LibraryAsset = {
                                                id: h.id,
                                                name: h.prompt || 'History Item',
                                                scope: 'my',
                                                category: (h.type === 'video-gen' ? 'video' : 'image') as any,
                                                tags: [],
                                                coverUrl: h.thumbnail || h.resultUrl || '',
                                                payload: {
                                                    type: (h.type === 'video-gen' ? 'video-display' : 'image-display') as any,
                                                    mediaType: (h.type === 'video-gen' ? 'video' : 'image') as any,
                                                    url: h.resultUrl || '',
                                                },
                                                createdAt: new Date(h.timestamp).toISOString(),
                                                updatedAt: new Date(h.timestamp).toISOString()
                                            };
                                            onUseAsset(tempAsset);
                                        }}
                                        onDelete={deleteHistoryItem}
                                        onSaveAsAsset={onSaveHistoryAsAsset || (() => { })}
                                    />
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </Panel>
    );
};
