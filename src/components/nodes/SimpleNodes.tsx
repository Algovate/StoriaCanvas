import React from 'react';
import './SimpleNodes.css';

interface SimpleNodeProps {
    id: string;
    width: number;
    height: number;
    content?: string;
    thumbnail?: string;
    onUpdate?: (updates: { content?: string }) => void;
    preventNativeDrag?: (e: React.DragEvent<HTMLElement>) => void;
}

export const SimpleVideoNode: React.FC<SimpleNodeProps> = ({ width, height, content }) => {
    return (
        <div className="item-content item-video">
            <div className="video-placeholder">
                <div className="play-icon">
                    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                        <circle cx="24" cy="24" r="20" fill="rgba(255,255,255,0.2)" />
                        <path d="M20 16L32 24L20 32V16Z" fill="white" />
                    </svg>
                </div>
                {content && <div className="video-title">{content}</div>}
                <div className="video-dimensions">{width}x{height}</div>
            </div>
        </div>
    );
};

export const SimpleImageNode: React.FC<SimpleNodeProps> = ({ thumbnail, preventNativeDrag }) => {
    return (
        <div className="item-content item-image">
            {thumbnail ? (
                <img
                    src={thumbnail}
                    alt=""
                    className="image-content"
                    draggable={false}
                    onDragStart={preventNativeDrag}
                />
            ) : (
                <div className="image-placeholder">
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                        <rect x="2" y="2" width="28" height="28" rx="4" stroke="#666" strokeWidth="2" />
                        <circle cx="11" cy="11" r="3" fill="#666" />
                        <path d="M2 24L10 16L16 22L22 16L30 24V26C30 28.2091 28.2091 30 26 30H6C3.79086 30 2 28.2091 2 26V24Z" fill="#666" />
                    </svg>
                </div>
            )}
        </div>
    );
};

export const SimpleTextNode: React.FC<SimpleNodeProps> = ({ content, onUpdate }) => {
    return (
        <div className="item-content item-text">
            <textarea
                defaultValue={content || '双击编辑文本'}
                className="text-content"
                onBlur={(e) => onUpdate?.({ content: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
            />
        </div>
    );
};

export const ShapeNode: React.FC = () => {
    return (
        <div className="item-content item-shape">
            <div className="shape-circle" />
        </div>
    );
};
