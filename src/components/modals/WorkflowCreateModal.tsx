import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { WorkflowNodeTemplate, WorkflowConnectionTemplate } from '@/types/workflow';
import { generateWorkflowDiagramSvg } from '@/lib/libraries/workflowLibrary';
import './WorkflowCreateModal.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type WorkflowModalMode = 'create' | 'update';

export interface WorkflowCreateModalProps {
    isOpen: boolean;
    mode: WorkflowModalMode;
    defaultName: string;
    defaultDescription: string;
    defaultCoverUrl: string;
    /** Node templates for generating diagram thumbnail */
    nodeTemplates: WorkflowNodeTemplate[];
    /** Connection templates for generating diagram thumbnail */
    connectionTemplates: WorkflowConnectionTemplate[];
    onClose: () => void;
    onCreate: (params: { name: string; description: string; coverUrl: string }) => void;
}

// ---------------------------------------------------------------------------
// Gradient presets (as backup options)
// ---------------------------------------------------------------------------

const GRADIENT_PRESETS = [
    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
    'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
    'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
];

function gradientToSvgDataUrl(gradient: string): string {
    const match = gradient.match(/#([0-9a-fA-F]{6})\s*\d+%.*?#([0-9a-fA-F]{6})\s*\d+%/);
    const c1 = match ? `#${match[1]}` : '#667eea';
    const c2 = match ? `#${match[2]}` : '#764ba2';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const WorkflowCreateModal: React.FC<WorkflowCreateModalProps> = ({
    isOpen,
    mode,
    defaultName,
    defaultDescription,
    defaultCoverUrl,
    nodeTemplates,
    connectionTemplates,
    onClose,
    onCreate,
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [coverUrl, setCoverUrl] = useState('');
    const [selectedPreset, setSelectedPreset] = useState(-1); // -1 = diagram, 0+ = gradient

    // Auto-generated diagram thumbnail
    const diagramUrl = useMemo(
        () => generateWorkflowDiagramSvg(nodeTemplates, connectionTemplates),
        [nodeTemplates, connectionTemplates],
    );

    // Reset form when modal opens
    useEffect(() => {
        if (!isOpen) return;
        setName(defaultName || '');
        setDescription(defaultDescription || '');
        // If there's a real image cover (not a fallback SVG), use it; otherwise use diagram
        if (defaultCoverUrl && !defaultCoverUrl.includes('Workflow</text>') && !defaultCoverUrl.startsWith('data:image/svg')) {
            setCoverUrl(defaultCoverUrl);
            setSelectedPreset(-2); // custom image
        } else {
            setCoverUrl(diagramUrl);
            setSelectedPreset(-1); // diagram
        }
    }, [isOpen, defaultName, defaultDescription, defaultCoverUrl, diagramUrl]);

    const handleSelectDiagram = useCallback(() => {
        setSelectedPreset(-1);
        setCoverUrl(diagramUrl);
    }, [diagramUrl]);

    const handleSelectGradient = useCallback((idx: number) => {
        setSelectedPreset(idx);
        setCoverUrl(gradientToSvgDataUrl(GRADIENT_PRESETS[idx]));
    }, []);

    const canSubmit = useMemo(() => name.trim().length > 0, [name]);

    const handleSubmit = useCallback(() => {
        if (!canSubmit) return;
        onCreate({ name: name.trim(), description: description.trim(), coverUrl });
    }, [canSubmit, name, description, coverUrl, onCreate]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey && canSubmit) {
            e.preventDefault();
            handleSubmit();
        }
        if (e.key === 'Escape') {
            onClose();
        }
    }, [canSubmit, handleSubmit, onClose]);

    if (!isOpen) return null;

    const nodeCount = nodeTemplates.length;
    const connectionCount = connectionTemplates.length;

    return (
        <div className="wf-create-overlay" onMouseDown={onClose}>
            <section className="wf-create-modal" onMouseDown={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
                <div className="wf-create-top-glow" />

                {/* Header */}
                <div className="wf-create-header">
                    <h2 className="wf-create-title">{mode === 'create' ? 'Create Workflow' : 'Update Workflow'}</h2>
                    <button className="wf-create-close" onClick={onClose}>
                        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M4.5 4.5L13.5 13.5M13.5 4.5L4.5 13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div className="wf-create-body">
                    {/* Cover */}
                    <div className="wf-create-cover-col">
                        <label className="wf-create-label">Thumbnail</label>
                        <div className="wf-create-cover-wrap">
                            <img src={coverUrl} alt="cover" className="wf-create-cover-img" />
                        </div>
                        <div className="wf-create-preset-row">
                            {/* Diagram swatch */}
                            <button
                                className={`wf-create-preset-swatch wf-create-preset-diagram ${selectedPreset === -1 ? 'active' : ''}`}
                                onClick={handleSelectDiagram}
                                title="Auto diagram"
                            >
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                    <rect x="1" y="3" width="4" height="3" rx="0.8" stroke="currentColor" strokeWidth="1" />
                                    <rect x="9" y="3" width="4" height="3" rx="0.8" stroke="currentColor" strokeWidth="1" />
                                    <rect x="5" y="8" width="4" height="3" rx="0.8" stroke="currentColor" strokeWidth="1" />
                                    <path d="M5 4.5L9 4.5" stroke="currentColor" strokeWidth="0.8" />
                                    <path d="M5 9.5L3 6" stroke="currentColor" strokeWidth="0.8" />
                                    <path d="M9 9.5L11 6" stroke="currentColor" strokeWidth="0.8" />
                                </svg>
                            </button>
                            {/* Gradient swatches */}
                            {GRADIENT_PRESETS.map((gradient, idx) => (
                                <button
                                    key={idx}
                                    className={`wf-create-preset-swatch ${selectedPreset === idx ? 'active' : ''}`}
                                    style={{ background: gradient }}
                                    onClick={() => handleSelectGradient(idx)}
                                    title={`Color ${idx + 1}`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Fields */}
                    <div className="wf-create-fields">
                        <label className="wf-create-label">Name <span className="wf-create-required">*</span></label>
                        <input
                            className="wf-create-input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Text → Image Pipeline"
                            autoFocus
                        />

                        <label className="wf-create-label">Description</label>
                        <textarea
                            className="wf-create-input wf-create-textarea"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="What does this workflow do?"
                            rows={3}
                        />

                        <div className="wf-create-stats">
                            <span className="wf-create-stat">
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                    <rect x="2" y="2" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
                                </svg>
                                {nodeCount} node{nodeCount !== 1 && 's'}
                            </span>
                            <span className="wf-create-stat">
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                    <path d="M3 7H11M8 4L11 7L8 10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                {connectionCount} connection{connectionCount !== 1 && 's'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <footer className="wf-create-footer">
                    <button className="wf-create-cancel" onClick={onClose}>Cancel</button>
                    <button className="wf-create-submit" disabled={!canSubmit} onClick={handleSubmit}>
                        {mode === 'create' ? 'Create' : 'Update'}
                    </button>
                </footer>
            </section>
        </div>
    );
};
