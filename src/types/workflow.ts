import { LineStyle, NodeType } from './index';

// ---------------------------------------------------------------------------
// Workflow template types
// ---------------------------------------------------------------------------

export interface WorkflowNodeTemplate {
    templateId: string;
    type: NodeType;
    /** User-visible label shown above the node (e.g. "Enter the color code") */
    label?: string;
    /** Position relative to workflow origin (0,0 = top-left of bounding box) */
    relativeX: number;
    relativeY: number;
    width: number;
    height: number;
    /** Default prompt text (preserved from source group) */
    prompt?: string;
    /** Port configuration */
    ports?: {
        source?: string[];
        target?: string[];
    };
}

export interface WorkflowConnectionTemplate {
    sourceTemplateId: string;
    targetTemplateId: string;
    sourcePort?: string;
    targetPort?: string;
    lineStyle: LineStyle;
}

export type WorkflowScope = 'public' | 'my';

export interface Workflow {
    id: string;
    scope: WorkflowScope;
    name: string;
    description?: string;
    coverUrl: string;
    tags: string[];
    nodes: WorkflowNodeTemplate[];
    connections: WorkflowConnectionTemplate[];
    createdAt: string;
    updatedAt: string;
    /** The groupId this workflow was last saved from (for "Update Workflow") */
    sourceGroupId?: string;
}
