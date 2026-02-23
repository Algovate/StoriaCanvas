import { useState, useCallback } from 'react';
import { CanvasItem, Connection, Group } from '@/types';
import { Workflow, WorkflowNodeTemplate, WorkflowConnectionTemplate } from '@/types/workflow';
import { createWorkflowFromGroup, updateWorkflowFromGroup, inferWorkflowCover, createWorkflowTemplatesFromGroup } from '@/lib/libraries/workflowLibrary';
import { useWorkflowLibrary } from './useWorkflowLibrary';

export type WorkflowModalMode = 'create' | 'update';

interface UseWorkflowModalProps {
    activeGroup: Group | null;
    items: CanvasItem[];
    connections: Connection[];
    workflowLib: ReturnType<typeof useWorkflowLibrary>;
    onSuccess: (message: string) => void;
    onError: (message: string) => void;
    onWorkflowCreated: (wf: Workflow, groupItems: CanvasItem[]) => void;
    onWorkflowUpdated: (wf: Workflow) => void;
}

export function useWorkflowModal({
    activeGroup,
    items,
    connections,
    workflowLib,
    onSuccess,
    onError,
    onWorkflowCreated,
    onWorkflowUpdated,
}: UseWorkflowModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<WorkflowModalMode>('create');
    const [defaults, setDefaults] = useState({ name: '', description: '', coverUrl: '' });
    const [templates, setTemplates] = useState<{ nodes: WorkflowNodeTemplate[]; connections: WorkflowConnectionTemplate[] }>({ nodes: [], connections: [] });

    const handleCreateWorkflow = useCallback(() => {
        if (!activeGroup) return;
        const groupItems = items.filter(i => activeGroup.itemIds.includes(i.id));
        if (groupItems.length === 0) return;

        setMode('create');
        setDefaults({ name: '', description: '', coverUrl: inferWorkflowCover(groupItems) });
        setTemplates(createWorkflowTemplatesFromGroup(groupItems, connections));
        setIsOpen(true);
    }, [activeGroup, items, connections]);

    const handleUpdateWorkflow = useCallback(() => {
        if (!activeGroup) return;
        const groupItems = items.filter(i => activeGroup.itemIds.includes(i.id));
        const wfId = groupItems[0]?.workflowId;
        if (!wfId) return;

        const existing = workflowLib.myWorkflows.find(w => w.id === wfId);
        if (!existing) {
            onError('Workflow not found');
            return;
        }

        setMode('update');
        setDefaults({ name: existing.name, description: existing.description || '', coverUrl: existing.coverUrl });
        setTemplates(createWorkflowTemplatesFromGroup(groupItems, connections));
        setIsOpen(true);
    }, [activeGroup, items, connections, workflowLib, onError]);

    const handleSubmit = useCallback((params: { name: string; description: string; coverUrl: string }) => {
        if (!activeGroup) return;
        const groupItems = items.filter(i => activeGroup.itemIds.includes(i.id));
        if (groupItems.length === 0) return;

        if (mode === 'create') {
            const wf = createWorkflowFromGroup(params.name, groupItems, connections, params.coverUrl);
            wf.description = params.description;
            workflowLib.saveWorkflow(wf);
            onWorkflowCreated(wf, groupItems);
            onSuccess(`Workflow "${wf.name}" saved!`);
        } else {
            const wfId = groupItems[0]?.workflowId;
            const existing = wfId ? workflowLib.myWorkflows.find(w => w.id === wfId) : undefined;
            if (!existing) {
                onError('Workflow not found');
                return;
            }
            const updated = updateWorkflowFromGroup(existing, groupItems, connections);
            updated.name = params.name;
            updated.description = params.description;
            updated.coverUrl = params.coverUrl;
            workflowLib.updateWorkflow(updated);
            onWorkflowUpdated(updated);
            onSuccess(`Workflow "${updated.name}" updated!`);
        }
        setIsOpen(false);
    }, [activeGroup, items, connections, mode, workflowLib, onSuccess, onError, onWorkflowCreated, onWorkflowUpdated]);

    return {
        isOpen,
        mode,
        defaults,
        templates,
        setIsOpen,
        handleCreateWorkflow,
        handleUpdateWorkflow,
        handleSubmit,
    };
}
