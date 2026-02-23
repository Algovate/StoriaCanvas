import React, { useState } from 'react';
import { Workflow } from '@/types/workflow';

interface WorkflowCardProps {
    workflow: Workflow;
    isMyWorkflow: boolean;
    onApply: (w: Workflow) => void;
    onDelete: (id: string) => void;
}

export const WorkflowCard: React.FC<WorkflowCardProps> = ({ workflow, isMyWorkflow, onApply, onDelete }) => {
    const [coverBroken, setCoverBroken] = useState(false);

    return (
        <article className="workflow-card">
            <div className="workflow-card-cover-wrap">
                {!coverBroken ? (
                    <img
                        src={workflow.coverUrl}
                        alt={workflow.name}
                        className="workflow-card-cover"
                        onError={() => setCoverBroken(true)}
                    />
                ) : (
                    <div className="workflow-card-cover-fallback">
                        <span>Preview unavailable</span>
                    </div>
                )}
                <button
                    className="workflow-card-apply-fab"
                    onClick={(e) => {
                        e.stopPropagation();
                        onApply(workflow);
                    }}
                    title="Apply workflow to canvas"
                >
                    Apply
                </button>
                {isMyWorkflow && (
                    <button
                        className="workflow-card-delete-fab"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete(workflow.id);
                        }}
                        title="Delete workflow"
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path
                                d="M4 5H12M6 5V4H10V5M11.2 5V12.2C11.2 12.64 10.84 13 10.4 13H5.6C5.16 13 4.8 12.64 4.8 12.2V5H11.2Z"
                                stroke="currentColor"
                                strokeWidth="1.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>
                )}
            </div>
            <h3>{workflow.name}</h3>
            <div className="workflow-card-meta">
                <span className="workflow-card-badge">
                    {workflow.nodes.length} node{workflow.nodes.length !== 1 ? 's' : ''}
                </span>
                {workflow.connections.length > 0 && (
                    <span className="workflow-card-badge">
                        {workflow.connections.length} link{workflow.connections.length !== 1 ? 's' : ''}
                    </span>
                )}
            </div>
            {workflow.description && <p>{workflow.description}</p>}
        </article>
    );
};
