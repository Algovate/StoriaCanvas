import React from 'react';
import './ReferenceImageList.css';

interface ReferenceImageListProps {
    inputImageUrl?: string;
    inputImages?: Array<{ id: string; url: string }>;
    inputVideoUrl?: string;
    inputAudioUrl?: string; // Added audio support
    onDragStart?: (e: React.DragEvent<HTMLElement>) => void;
}

export const ReferenceImageList: React.FC<ReferenceImageListProps> = ({
    inputImageUrl,
    inputImages,
    inputVideoUrl,
    inputAudioUrl,
    onDragStart,
}) => {
    if (!inputImageUrl && (!inputImages || inputImages.length === 0) && !inputVideoUrl && !inputAudioUrl) {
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
                {inputVideoUrl && (
                    <div className="reference-image-item" title={`Video Input (Ref ${currentIndex})`} style={{ width: 'auto', maxWidth: 120 }}>
                        <span className="reference-number-badge">{currentIndex++}</span>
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
                )}

                {inputAudioUrl && (
                    <div className="reference-image-item reference-audio-item" title={`Audio Input (Ref ${currentIndex})`}>
                        <span className="reference-number-badge">{currentIndex++}</span>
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
                )}

                {inputImages && inputImages.length > 0 ? (
                    inputImages.map((img) => (
                        <div key={img.id} className="reference-image-item" title={`Reference Image (Ref ${currentIndex})`}>
                            <span className="reference-number-badge">{currentIndex++}</span>
                            <img
                                src={img.url}
                                alt="Reference"
                                draggable={false}
                                onDragStart={handleDragStart}
                            />
                        </div>
                    ))
                ) : (
                    inputImageUrl && (
                        <div className="reference-image-item" title={`Reference Image (Ref ${currentIndex})`}>
                            <span className="reference-number-badge">{currentIndex++}</span>
                            <img
                                src={inputImageUrl}
                                alt="Reference"
                                draggable={false}
                                onDragStart={handleDragStart}
                            />
                        </div>
                    )
                )}
            </div>
        </div>
    );
};
