import React from 'react';
import { StoryboardShot, CanvasItem } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import { createCanvasItem } from '@/lib/nodes/nodeDefaults';

interface StoryboardCardProps {
    data: {
        title: string;
        shots: any[];
    };
    onCreateNode?: (node: CanvasItem) => void;
    viewportCenter?: { x: number; y: number };
}

export const StoryboardCard: React.FC<StoryboardCardProps> = ({ data, onCreateNode, viewportCenter }) => {

    const handleCreateStoryboardNode = () => {
        if (!onCreateNode || !data || !viewportCenter) return;

        const shots: StoryboardShot[] = (data.shots || []).map((shot: any, index: number) => ({
            id: uuidv4(),
            shotNumber: index + 1,
            visualDescription: shot.visual || '',
            contentDescription: shot.note || '',
            dialogue: shot.audio || '',
            startSeconds: index * 3,
            durationSeconds: 3,
            sceneLabel: data.title || `Scene ${index + 1}`
        }));

        const newNode = createCanvasItem({
            id: uuidv4(),
            type: 'storyboard',
            center: viewportCenter,
            zIndex: 10,
            extras: {
                storyboardShots: shots,
                content: data.title || 'AI Generated Storyboard'
            }
        });

        onCreateNode(newNode);
    };

    return (
        <div className="storyboard-card">
            <div className="storyboard-card-header">
                <span>{data.title} - {data.shots.length} shots</span>
                {onCreateNode && (
                    <button
                        className="chat-card-action-btn"
                        onClick={handleCreateStoryboardNode}
                        title="Create Node on Canvas"
                    >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M7 1V13M1 7H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        Create Node
                    </button>
                )}
            </div>
            <div className="storyboard-shot-list">
                {data.shots.map((shot: any) => (
                    <div key={shot.id} className="storyboard-shot-item">
                        <div className="shot-number">{shot.id}.</div>
                        <div className="shot-content">
                            <div className="shot-visual">
                                <strong>[Visual]</strong> {shot.visual}
                            </div>
                            <div className="shot-audio">
                                <strong>[Audio]</strong> {shot.audio}
                            </div>
                            <div className="shot-note" style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                                {shot.note}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
