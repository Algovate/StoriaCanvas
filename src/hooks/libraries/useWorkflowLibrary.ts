import { useCallback, useEffect, useState } from 'react';
import { Workflow } from '@/types/workflow';
import {
    WORKFLOW_STORAGE_KEY,
    PUBLIC_WORKFLOWS,
    parseStoredWorkflows,
} from '@/lib/libraries/workflowLibrary';

export function useWorkflowLibrary() {
    const [myWorkflows, setMyWorkflows] = useState<Workflow[]>(() =>
        parseStoredWorkflows(localStorage.getItem(WORKFLOW_STORAGE_KEY)),
    );
    const [isOpen, setIsOpen] = useState(false);

    // Sync to localStorage
    useEffect(() => {
        localStorage.setItem(WORKFLOW_STORAGE_KEY, JSON.stringify(myWorkflows));
    }, [myWorkflows]);

    const saveWorkflow = useCallback((wf: Workflow) => {
        setMyWorkflows(prev => [wf, ...prev]);
    }, []);

    const updateWorkflow = useCallback((wf: Workflow) => {
        setMyWorkflows(prev =>
            prev.map(existing => (existing.id === wf.id ? wf : existing)),
        );
    }, []);

    const deleteWorkflow = useCallback((id: string) => {
        setMyWorkflows(prev => prev.filter(w => w.id !== id));
    }, []);

    const openPanel = useCallback(() => setIsOpen(true), []);
    const closePanel = useCallback(() => setIsOpen(false), []);

    return {
        publicWorkflows: PUBLIC_WORKFLOWS,
        myWorkflows,
        isOpen,
        openPanel,
        closePanel,
        saveWorkflow,
        updateWorkflow,
        deleteWorkflow,
    };
}
