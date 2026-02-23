import React from 'react';
import { LibraryScene } from '@/types/scene';
import './SceneCard.css';

interface SceneCardProps {
    scene: LibraryScene;
    isMyScene?: boolean;
    onUse: (scene: LibraryScene) => void;
    onEdit?: (scene: LibraryScene) => void;
    onDelete?: (id: string) => void;
    isDragging?: boolean;
}

export const SceneCard: React.FC<SceneCardProps> = ({
    scene,
    isMyScene,
    onUse,
    onEdit,
    onDelete,
    isDragging
}) => {
    return (
        <div
            className={`scene-card ${isDragging ? 'dragging' : ''}`}
            draggable
            onDragStart={(e) => {
                e.dataTransfer.setData('application/json', JSON.stringify({
                    type: 'scene',
                    data: scene
                }));
            }}
        >
            <div className="scene-card-preview">
                <img
                    src={scene.imageUrl}
                    alt={scene.name}
                    loading="lazy"
                    onError={(e) => {
                        e.currentTarget.src = `https://via.placeholder.com/400x300?text=${encodeURIComponent(scene.name)}`;
                        e.currentTarget.onerror = null; // Prevent infinite loop
                    }}
                />
                <div className="scene-card-overlay">
                    <button
                        className="scene-card-btn use"
                        onClick={(e) => { e.stopPropagation(); onUse(scene); }}
                    >
                        Use
                    </button>
                    {isMyScene && onEdit && (
                        <button
                            className="scene-card-btn edit"
                            onClick={(e) => { e.stopPropagation(); onEdit(scene); }}
                            title="Edit Scene"
                        >
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                <path d="M7.5 3.5L10.5 6.5M9.5 1.5L12.5 4.5L3.5 13.5H0.5V10.5L9.5 1.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    )}
                    {isMyScene && onDelete && (
                        <button
                            className="scene-card-btn delete"
                            onClick={(e) => { e.stopPropagation(); onDelete(scene.id); }}
                            title="Delete Scene"
                        >
                            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                <path d="M2.5 3.5H11.5M4.5 3.5V2.5C4.5 1.94772 4.94772 1.5 5.5 1.5H8.5C9.05228 1.5 9.5 1.94772 9.5 2.5V3.5M5.5 6.5V10.5M8.5 6.5V10.5M3.5 3.5V11.5C3.5 12.0523 3.94772 12.5 4.5 12.5H9.5C10.0523 12.5 10.5 12.0523 10.5 11.5V3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    )}
                </div>
            </div>
            <div className="scene-card-info">
                <div className="scene-card-header">
                    <h3 className="scene-name">{scene.name}</h3>
                </div>
                <p className="scene-description">{scene.description}</p>
                <div className="scene-tags">
                    {scene.tags.slice(0, 3).map((tag, i) => (
                        <span key={i} className="scene-tag">{tag}</span>
                    ))}
                    {scene.tags.length > 3 && (
                        <span className="scene-tag">+{scene.tags.length - 3}</span>
                    )}
                </div>
            </div>
        </div >
    );
};
