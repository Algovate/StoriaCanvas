import React from 'react';
import { StoryboardShot } from '../../types';
import { FrameEmptyIcon, PlusSmallIcon, VideoGenIcon } from './StoryboardIcons';
import { ShotUpdate, stopAndRun, stopPointerDown } from './storyboardUtils';

interface StoryboardCreativeViewProps {
    shots: StoryboardShot[];
    onUpdateShot?: (shotId: string, updates: ShotUpdate) => void;
    onRemoveShot?: (shotId: string) => void;
    onUploadFrame?: (shotId: string, file: File | null) => void;
    onDuplicateShot?: (shotId: string) => void;
    onMoveShot?: (shotId: string, direction: 'up' | 'down') => void;
    onCreateVideoNode?: (shot: StoryboardShot) => void;
}

export const StoryboardCreativeView: React.FC<StoryboardCreativeViewProps> = ({
    shots,
    onUpdateShot,
    onRemoveShot,
    onUploadFrame,
    onDuplicateShot,
    onMoveShot,
    onCreateVideoNode,
}) => (
    <div className="storyboard-creative-grid">
        {shots.map((shot, shotIndex) => {
            const isFirst = shotIndex === 0;
            const isLast = shotIndex === shots.length - 1;
            const pills = [
                shot.shotSize,
                shot.cameraAngle,
                shot.cameraMovement,
                shot.focalDepth,
                shot.lighting,
            ].filter(Boolean);

            return (
                <article key={shot.id} className="storyboard-creative-card">
                    {/* Media area */}
                    <div className="storyboard-creative-media">
                        {shot.firstFrameImage ? (
                            <img src={shot.firstFrameImage} alt={`Shot ${shot.shotNumber}`} draggable={false} />
                        ) : (
                            <div className="storyboard-frame-empty">
                                <FrameEmptyIcon />
                                <span>No frame</span>
                            </div>
                        )}
                        <span className="storyboard-badge-left">#{shot.shotNumber}</span>
                        <span className="storyboard-badge-right">{shot.durationSeconds}s</span>
                        {onMoveShot && (
                            <div className="storyboard-creative-move-btns">
                                <button
                                    className="storyboard-move-btn"
                                    disabled={isFirst}
                                    onClick={(e) => stopAndRun(e, () => onMoveShot?.(shot.id, 'up'))}
                                    title="Move left"
                                >←</button>
                                <button
                                    className="storyboard-move-btn"
                                    disabled={isLast}
                                    onClick={(e) => stopAndRun(e, () => onMoveShot?.(shot.id, 'down'))}
                                    title="Move right"
                                >→</button>
                            </div>
                        )}
                    </div>

                    {/* Body */}
                    <div className="storyboard-creative-body" onMouseDown={stopPointerDown}>
                        {/* Editable visual description */}
                        <textarea
                            className="storyboard-creative-editable storyboard-creative-visual"
                            value={shot.visualDescription}
                            placeholder="Visual description..."
                            rows={2}
                            onChange={(e) => onUpdateShot?.(shot.id, { visualDescription: e.target.value })}
                            onClick={(e) => e.stopPropagation()}
                        />

                        {/* Editable content description */}
                        <textarea
                            className="storyboard-creative-editable storyboard-creative-content"
                            value={shot.contentDescription}
                            placeholder="Content description..."
                            rows={1}
                            onChange={(e) => onUpdateShot?.(shot.id, { contentDescription: e.target.value })}
                            onClick={(e) => e.stopPropagation()}
                        />

                        {/* Metadata pills */}
                        {pills.length > 0 && (
                            <div className="storyboard-creative-pills">
                                {pills.map((pill, i) => (
                                    <span key={i} className="storyboard-creative-pill">{pill}</span>
                                ))}
                            </div>
                        )}

                        {/* Scene tag + frame upload */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                            <span className="storyboard-scene-tag">{shot.sceneLabel}</span>
                            {onUploadFrame && (
                                <label className="storyboard-upload-btn" onMouseDown={stopPointerDown} style={{ marginLeft: 'auto' }}>
                                    <PlusSmallIcon />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={(e) => onUploadFrame?.(shot.id, e.target.files?.[0] || null)}
                                    />
                                </label>
                            )}
                            {onCreateVideoNode && (
                                <button
                                    className="storyboard-action-btn storyboard-videogen-btn"
                                    style={{ height: 22, padding: '0 7px', fontSize: 10 }}
                                    onClick={(e) => stopAndRun(e, () => onCreateVideoNode?.(shot))}
                                    title="Generate video"
                                >
                                    <VideoGenIcon />
                                </button>
                            )}
                            {onDuplicateShot && (
                                <button
                                    className="storyboard-action-btn storyboard-duplicate-btn"
                                    style={{ height: 22, padding: '0 7px', fontSize: 10 }}
                                    onClick={(e) => stopAndRun(e, () => onDuplicateShot?.(shot.id))}
                                    title="Duplicate shot"
                                >
                                    ⧉
                                </button>
                            )}
                            {onRemoveShot && (
                                <button
                                    className="storyboard-remove-btn"
                                    style={{ height: 22, padding: '0 7px', fontSize: 10, marginLeft: (onUploadFrame || onDuplicateShot) ? 0 : 'auto' }}
                                    onClick={(e) => stopAndRun(e, () => onRemoveShot?.(shot.id))}
                                    title="Delete shot"
                                >
                                    ×
                                </button>
                            )}
                        </div>
                    </div>
                </article>
            );
        })}
    </div>
);
