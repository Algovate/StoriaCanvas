import React, { useState } from 'react';
import { Workflow } from '@/types/workflow';
import './WorkflowPanel.css';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface WorkflowPanelProps {
    isOpen: boolean;
    publicWorkflows: Workflow[];
    myWorkflows: Workflow[];
    onClose: () => void;
    onApplyWorkflow: (workflow: Workflow) => void;
    onDeleteMyWorkflow: (workflowId: string) => void;
}

type PanelTab = 'public' | 'my';

const TAB_OPTIONS: { key: PanelTab; label: string }[] = [
    { key: 'public', label: 'Public Workflow' },
    { key: 'my', label: 'My Workflows' },
];

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

import { WorkflowCard } from '@/components/cards/WorkflowCard';

import { Panel } from '@/components/common/Panel';

// ... (imports remain)

export const WorkflowPanel: React.FC<WorkflowPanelProps> = ({
    isOpen,
    publicWorkflows,
    myWorkflows,
    onClose,
    onApplyWorkflow,
    onDeleteMyWorkflow,
}) => {
    const [tab, setTab] = useState<PanelTab>('public');

    // Escape listener removed (handled by Panel)

    const workflows = tab === 'public' ? publicWorkflows : myWorkflows;

    return (
        <Panel
            isOpen={isOpen}
            onClose={onClose}
            className="workflow-panel"
            headerContent={
                <>
                    {TAB_OPTIONS.map((option) => (
                        <button
                            key={option.key}
                            className={`workflow-panel-tab ${tab === option.key ? 'active' : ''}`}
                            onClick={() => setTab(option.key)}
                        >
                            {option.label}
                        </button>
                    ))}
                </>
            }
        >


            {/* Grid */}
            <div className="workflow-panel-grid">
                {workflows.length === 0 ? (
                    <div className="workflow-panel-empty">
                        {tab === 'my'
                            ? 'No workflows yet. Group some nodes and click "Create Workflow" to save one.'
                            : 'No public workflows available.'}
                    </div>
                ) : (
                    workflows.map((wf) => (
                        <WorkflowCard
                            key={wf.id}
                            workflow={wf}
                            isMyWorkflow={tab === 'my'}
                            onApply={onApplyWorkflow}
                            onDelete={onDeleteMyWorkflow}
                        />
                    ))
                )}
            </div>
        </Panel>
    );
};
