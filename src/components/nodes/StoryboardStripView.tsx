import React, { useState } from 'react';
import { StoryboardColumnKey, StoryboardShot } from '../../types';
import { ChevronIcon, FrameEmptyIcon, VideoGenIcon } from './StoryboardIcons';
import { ShotUpdate, stopAndRun, stopPointerDown } from './storyboardUtils';

interface StoryboardStripViewProps {
    shots: StoryboardShot[];
    visibleColumns: StoryboardColumnKey[];
    onUploadFrame?: (shotId: string, file: File | null) => void;
    onUpdateShot?: (shotId: string, updates: ShotUpdate) => void;
    onRemoveShot?: (shotId: string) => void;
    onDuplicateShot?: (shotId: string) => void;
    onMoveShot?: (shotId: string, direction: 'up' | 'down') => void;
    onCreateVideoNode?: (shot: StoryboardShot) => void;
}

export const StoryboardStripView: React.FC<StoryboardStripViewProps> = ({
    shots,
    visibleColumns,
    onUploadFrame,
    onUpdateShot,
    onRemoveShot,
    onDuplicateShot,
    onMoveShot,
    onCreateVideoNode,
}) => {
    const [expandedId, setExpandedId] = useState<string | null>(null);

    const toggleExpand = (shotId: string) => {
        setExpandedId((prev) => (prev === shotId ? null : shotId));
    };

    return (
        <div className="storyboard-strip-list">
            {shots.map((shot, shotIndex) => {
                const isExpanded = expandedId === shot.id;
                const chips = [shot.shotSize, shot.cameraAngle, `${shot.durationSeconds}s`].filter(Boolean);
                const isFirst = shotIndex === 0;
                const isLast = shotIndex === shots.length - 1;

                return (
                    <div
                        key={shot.id}
                        className={`storyboard-strip ${isExpanded ? 'expanded' : ''}`}
                    >
                        {/* Summary row */}
                        <div
                            className="storyboard-strip-summary"
                            onMouseDown={stopPointerDown}
                            onClick={(e) => stopAndRun(e, () => toggleExpand(shot.id))}
                        >
                            {/* Frame thumbnail */}
                            <div className="storyboard-strip-frame">
                                {shot.firstFrameImage ? (
                                    <img src={shot.firstFrameImage} alt={`Shot ${shot.shotNumber}`} draggable={false} />
                                ) : (
                                    <div className="storyboard-frame-empty">
                                        <FrameEmptyIcon />
                                    </div>
                                )}
                            </div>

                            {/* Info */}
                            <div className="storyboard-strip-info">
                                <div className="storyboard-strip-top-row">
                                    <span className="storyboard-strip-shot-num">#{shot.shotNumber}</span>
                                    <span className="storyboard-strip-scene">{shot.sceneLabel}</span>
                                    {onMoveShot && (
                                        <div className="storyboard-strip-move-btns" onClick={(e) => e.stopPropagation()}>
                                            <button
                                                className="storyboard-move-btn"
                                                disabled={isFirst}
                                                onClick={(e) => stopAndRun(e, () => onMoveShot?.(shot.id, 'up'))}
                                                title="Move up"
                                            >↑</button>
                                            <button
                                                className="storyboard-move-btn"
                                                disabled={isLast}
                                                onClick={(e) => stopAndRun(e, () => onMoveShot?.(shot.id, 'down'))}
                                                title="Move down"
                                            >↓</button>
                                        </div>
                                    )}
                                    {onCreateVideoNode && (
                                        <button
                                            className="storyboard-move-btn storyboard-videogen-inline"
                                            onClick={(e) => stopAndRun(e, () => onCreateVideoNode?.(shot))}
                                            title="Generate video from this shot"
                                        >
                                            <VideoGenIcon />
                                        </button>
                                    )}
                                    <ChevronIcon />
                                </div>

                                {chips.length > 0 && (
                                    <div className="storyboard-strip-chips">
                                        {chips.map((chip, i) => (
                                            <span key={i} className="storyboard-meta-chip">{chip}</span>
                                        ))}
                                    </div>
                                )}

                                {shot.visualDescription && (
                                    <p className="storyboard-strip-desc">{shot.visualDescription}</p>
                                )}
                            </div>
                        </div>

                        {/* Expanded detail panel */}
                        {isExpanded && (
                            <StripDetailPanel
                                shot={shot}
                                visibleColumns={visibleColumns}
                                onUploadFrame={onUploadFrame}
                                onUpdateShot={onUpdateShot}
                                onRemoveShot={onRemoveShot}
                                onDuplicateShot={onDuplicateShot}
                                onCreateVideoNode={onCreateVideoNode ? () => onCreateVideoNode(shot) : undefined}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
};

/* ─── Detail Panel (expanded strip) ─── */

interface StripDetailPanelProps {
    shot: StoryboardShot;
    visibleColumns: StoryboardColumnKey[];
    onUploadFrame?: (shotId: string, file: File | null) => void;
    onUpdateShot?: (shotId: string, updates: ShotUpdate) => void;
    onRemoveShot?: (shotId: string) => void;
    onDuplicateShot?: (shotId: string) => void;
    onCreateVideoNode?: () => void;
}

const StripDetailPanel: React.FC<StripDetailPanelProps> = ({
    shot,
    visibleColumns,
    onUploadFrame,
    onUpdateShot,
    onRemoveShot,
    onDuplicateShot,
    onCreateVideoNode,
}) => {
    const textFields: { key: StoryboardColumnKey; label: string; placeholder: string; multiline?: boolean }[] = [
        { key: 'shotSize', label: 'Shot Size', placeholder: 'e.g. LS, MS, CU...' },
        { key: 'cameraAngle', label: 'Angle', placeholder: 'e.g. Low-Angle, Eye-Level...' },
        { key: 'cameraMovement', label: 'Movement', placeholder: 'Camera movement...', multiline: true },
        { key: 'focalDepth', label: 'Focal / DOF', placeholder: 'Focal length & depth of field...', multiline: true },
        { key: 'lighting', label: 'Lighting', placeholder: 'Lighting setup...', multiline: true },
        { key: 'music', label: 'Music', placeholder: 'Music notes...', multiline: true },
        { key: 'dialogue', label: 'Dialogue', placeholder: 'Dialogue & voice-over...', multiline: true },
    ];

    return (
        <div className="storyboard-strip-detail" onMouseDown={stopPointerDown}>
            {/* Frame upload */}
            {visibleColumns.includes('firstFrameImage') && (
                <div className="storyboard-strip-frame-row">
                    {shot.firstFrameImage && (
                        <div className="storyboard-strip-frame-thumb">
                            <img src={shot.firstFrameImage} alt="" />
                        </div>
                    )}
                    <label className="storyboard-upload-btn" onMouseDown={stopPointerDown}>
                        Upload Frame
                        <input
                            type="file"
                            accept="image/*"
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => onUploadFrame?.(shot.id, e.target.files?.[0] || null)}
                        />
                    </label>
                </div>
            )}

            {/* Visual description */}
            {visibleColumns.includes('visualDescription') && (
                <DetailRow label="Visual">
                    <textarea
                        className="storyboard-strip-detail-input"
                        value={shot.visualDescription}
                        placeholder="Visual description..."
                        onChange={(e) => onUpdateShot?.(shot.id, { visualDescription: e.target.value })}
                        onClick={(e) => e.stopPropagation()}
                    />
                </DetailRow>
            )}

            {/* Content description */}
            {visibleColumns.includes('contentDescription') && (
                <DetailRow label="Content">
                    <textarea
                        className="storyboard-strip-detail-input"
                        value={shot.contentDescription}
                        placeholder="Content description..."
                        onChange={(e) => onUpdateShot?.(shot.id, { contentDescription: e.target.value })}
                        onClick={(e) => e.stopPropagation()}
                    />
                </DetailRow>
            )}

            {/* Timing numbers */}
            <DetailRow label="Timing">
                <div className="storyboard-strip-numbers">
                    {visibleColumns.includes('startSeconds') && (
                        <div className="storyboard-strip-num-group">
                            <label>Start (s)</label>
                            <input
                                type="number"
                                min={0}
                                value={shot.startSeconds}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                    const start = Number(e.target.value) || 0;
                                    onUpdateShot?.(shot.id, {
                                        startSeconds: start,
                                        endSeconds: start + Math.max(1, shot.durationSeconds),
                                    });
                                }}
                            />
                        </div>
                    )}
                    {visibleColumns.includes('endSeconds') && (
                        <div className="storyboard-strip-num-group">
                            <label>End (s)</label>
                            <input
                                type="number"
                                min={0}
                                value={shot.endSeconds ?? shot.startSeconds + shot.durationSeconds}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                    const nextEnd = Number(e.target.value);
                                    const safeEnd = Math.max(
                                        shot.startSeconds + 1,
                                        Number.isFinite(nextEnd) ? nextEnd : shot.startSeconds + shot.durationSeconds
                                    );
                                    onUpdateShot?.(shot.id, {
                                        endSeconds: safeEnd,
                                        durationSeconds: Math.max(1, safeEnd - shot.startSeconds),
                                    });
                                }}
                            />
                        </div>
                    )}
                    {visibleColumns.includes('durationSeconds') && (
                        <div className="storyboard-strip-num-group">
                            <label>Duration (s)</label>
                            <input
                                type="number"
                                min={1}
                                value={shot.durationSeconds}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                    const duration = Math.max(1, Number(e.target.value) || 1);
                                    onUpdateShot?.(shot.id, {
                                        durationSeconds: duration,
                                        endSeconds: shot.startSeconds + duration,
                                    });
                                }}
                            />
                        </div>
                    )}
                </div>
            </DetailRow>

            {/* Dynamic text fields */}
            {textFields.map(
                ({ key, label, placeholder, multiline }) =>
                    visibleColumns.includes(key) && (
                        <DetailRow key={key} label={label}>
                            {multiline ? (
                                <textarea
                                    className="storyboard-strip-detail-input"
                                    value={(shot as unknown as Record<string, unknown>)[key] as string || ''}
                                    placeholder={placeholder}
                                    onChange={(e) => onUpdateShot?.(shot.id, { [key]: e.target.value })}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            ) : (
                                <input
                                    className="storyboard-strip-detail-input"
                                    value={(shot as unknown as Record<string, unknown>)[key] as string || ''}
                                    placeholder={placeholder}
                                    onChange={(e) => onUpdateShot?.(shot.id, { [key]: e.target.value })}
                                    onClick={(e) => e.stopPropagation()}
                                />
                            )}
                        </DetailRow>
                    )
            )}

            {/* Shot number */}
            {visibleColumns.includes('shotNumber') && (
                <DetailRow label="Shot #">
                    <input
                        className="storyboard-strip-detail-input"
                        type="number"
                        min={1}
                        value={shot.shotNumber}
                        onChange={(e) => onUpdateShot?.(shot.id, { shotNumber: Number(e.target.value) || 1 })}
                        onClick={(e) => e.stopPropagation()}
                        style={{ width: 80 }}
                    />
                </DetailRow>
            )}

            {/* Actions */}
            <div className="storyboard-strip-actions">
                {onCreateVideoNode && (
                    <button
                        className="storyboard-action-btn storyboard-videogen-btn"
                        onClick={(e) => stopAndRun(e, onCreateVideoNode)}
                        title="Generate video from this shot"
                    >
                        <VideoGenIcon /> Generate Video
                    </button>
                )}
                {onDuplicateShot && (
                    <button
                        className="storyboard-action-btn storyboard-duplicate-btn"
                        onClick={(e) => stopAndRun(e, () => onDuplicateShot?.(shot.id))}
                        title="Duplicate shot"
                    >
                        ⧉ Duplicate
                    </button>
                )}
                <button
                    className="storyboard-remove-btn"
                    onClick={(e) => stopAndRun(e, () => onRemoveShot?.(shot.id))}
                    title="Delete shot"
                >
                    × Remove
                </button>
            </div>
        </div>
    );
};

/* ─── Reusable detail row ─── */

const DetailRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
    <div className="storyboard-strip-detail-row">
        <span className="storyboard-strip-detail-label">{label}</span>
        {children}
    </div>
);
