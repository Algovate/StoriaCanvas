import React from 'react';
import './ReferenceImageList.css';

interface ReferenceImageListProps {
    inputImages?: Array<{ id: string; url: string }>;
    inputVideoUrl?: string;
    inputAudioUrl?: string;
    onDragStart?: (e: React.DragEvent<HTMLElement>) => void;
    onItemClick?: (index: number) => void;
}

export const ReferenceImageList: React.FC<ReferenceImageListProps> = ({
    inputImages,
    inputVideoUrl,
    inputAudioUrl,
    onDragStart,
    onItemClick,
}) => {
    if ((!inputImages || inputImages.length === 0) && !inputVideoUrl && !inputAudioUrl) {
        return null;
    }

    const handleDragStart = (e: React.DragEvent<HTMLElement>) => {
        if (onDragStart) {
            onDragStart(e);
        } else {
            e.preventDefault();
        }
    };

    let currentIndex = 1;

    return (
        <div className="reference-image-section">
            <div className="reference-image-list">
                {inputVideoUrl && (() => {
                    const idx = currentIndex++;
                    return (
                        <div 
                            className="reference-image-item" 
                            title={`Video Input (@图${idx})`} 
                            style={{ width: 'auto', maxWidth: 120 }}
                            onClick={() => onItemClick?.(idx)}
                        >
                            <span className="reference-number-badge">@{idx}</span>
                            <video
                                src={inputVideoUrl}
                                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                                muted
                                autoPlay
                                loop
                                playsInline
                                draggable={false}
                                onDragStart={handleDragStart}
                            />
                        </div>
                    );
                })()}

                {inputAudioUrl && (() => {
                    const idx = currentIndex++;
                    return (
                        <div 
                            className="reference-image-item reference-audio-item" 
                            title={`Audio Input (@图${idx})`}
                            onClick={() => onItemClick?.(idx)}
                        >
                            <span className="reference-number-badge">@{idx}</span>
                            <div className="reference-audio-icon">
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M9 18V5l12-2v13" />
                                    <circle cx="6" cy="18" r="3" />
                                    <circle cx="18" cy="16" r="3" />
                                </svg>
                            </div>
                            <audio
                                src={inputAudioUrl}
                                controls
                                style={{ width: '100%', height: '24px', position: 'absolute', bottom: 4, left: 0, padding: '0 4px', boxSizing: 'border-box' }}
                                onDragStart={handleDragStart}
                            />
                        </div>
                    );
                })()}

                {inputImages?.map((img) => {
                    const idx = currentIndex++;
                    return (
                        <div 
                            key={img.id} 
                            className="reference-image-item" 
                            title={`Reference Image (@图${idx})`}
                            onClick={() => onItemClick?.(idx)}
                        >
                            <span className="reference-number-badge">@{idx}</span>
                            <img
                                src={img.url}
                                alt="Reference"
                                draggable={false}
                                onDragStart={handleDragStart}
                            />
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
