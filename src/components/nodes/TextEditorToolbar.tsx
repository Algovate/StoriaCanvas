import React from 'react';

interface TextEditorToolbarProps {
    onExecCommand: (command: string, value?: string) => void;
    onToggleExpand: (e: React.MouseEvent) => void;
    isExpanded: boolean;
    preventNativeDrag?: (e: React.MouseEvent) => void;
}

import { IconListBulleted, IconListNumbered, IconExpand, IconCollapse } from '../icons';

export const TextEditorToolbar: React.FC<TextEditorToolbarProps> = ({
    onExecCommand,
    onToggleExpand,
    isExpanded,
    preventNativeDrag
}) => {
    return (
        <div className="text-editor-toolbar" onMouseDown={preventNativeDrag as any}>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('formatBlock', 'H1')} title="Heading 1">H1</button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('formatBlock', 'H2')} title="Heading 2">H2</button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('formatBlock', 'H3')} title="Heading 3">H3</button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('formatBlock', 'P')} title="Paragraph">¶</button>

            <div className="text-editor-toolbar-separator" />

            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('bold')} title="Bold">B</button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('italic')} title="Italic">I</button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('underline')} title="Underline">U</button>

            <div className="text-editor-toolbar-separator" />

            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('insertUnorderedList')} title="Bullet List">
                <IconListBulleted />
            </button>
            <button className="text-editor-toolbar-btn" onClick={() => onExecCommand('insertOrderedList')} title="Numbered List">
                <IconListNumbered />
            </button>

            <button className="text-editor-toolbar-btn text-editor-expand-btn" onClick={onToggleExpand} title={isExpanded ? "Collapse" : "Expand"}>
                {isExpanded ? <IconCollapse /> : <IconExpand />}
            </button>
        </div>
    );
};

