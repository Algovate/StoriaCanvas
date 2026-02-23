import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { TextEditorToolbar } from './TextEditorToolbar';
import './TextEditorNode.css';

interface TextEditorNodeProps {
    id: string;
    content?: string;
    isExpanded?: boolean;
    onUpdate: (updates: { content?: string; isExpanded?: boolean }) => void;
    preventNativeDrag?: (e: React.DragEvent | React.MouseEvent | React.PointerEvent) => void;
}

export const TextEditorNode: React.FC<TextEditorNodeProps> = ({
    id: _id,
    content = '',
    isExpanded = false,
    onUpdate,
    preventNativeDrag
}) => {
    const contentRef = useRef<HTMLDivElement>(null);
    const [localContent, setLocalContent] = useState(content);

    // Sync external content changes to local state
    // (Only if not currently editing to avoid overriding user input? 
    // Actually, distinct local state usually implies we trust local info until save.
    // But for collaborative/undo-redo, we might need to respect props.)
    useEffect(() => {
        if (content !== localContent) {
            // Simple equality check to avoid loop if parent updates back same content
            setLocalContent(content);
        }
    }, [content]);

    // Sync local state to DOM (Handling View Switching & External Updates)
    useEffect(() => {
        if (contentRef.current) {
            // Only update DOM if it differs from state to avoid resetting cursor/state
            // This handles the correct initialization when switching views (mounting new div)
            // and external updates.
            if (contentRef.current.innerHTML !== localContent) {
                contentRef.current.innerHTML = localContent;
            }
        }
    }, [localContent, isExpanded]); // Re-run when content changes OR view toggles

    const handleInput = () => {
        if (contentRef.current) {
            const newContent = contentRef.current.innerHTML;
            setLocalContent(newContent);
        }
    };

    const handleBlur = () => {
        if (contentRef.current) {
            const currentHtml = contentRef.current.innerHTML;
            if (currentHtml !== content) {
                onUpdate({ content: currentHtml });
            }
        }
    };

    const execCommand = (command: string, value: string | undefined = undefined) => {
        document.execCommand(command, false, value);
        if (contentRef.current) contentRef.current.focus();
        handleInput();
    };

    const toggleExpand = (e: React.MouseEvent) => {
        e.stopPropagation();
        // Save current content before toggling to ensure persistence
        if (contentRef.current) {
            onUpdate({
                isExpanded: !isExpanded,
                content: contentRef.current.innerHTML // Save content on toggle
            });
        } else {
            onUpdate({ isExpanded: !isExpanded });
        }
    };

    return (
        <>
            <div className="text-editor-node">
                {/* Normal View */}
                {!isExpanded && (
                    <>
                        <TextEditorToolbar
                            onExecCommand={execCommand}
                            onToggleExpand={toggleExpand}
                            isExpanded={isExpanded}
                            preventNativeDrag={preventNativeDrag}
                        />

                        <div
                            ref={contentRef}
                            className="text-editor-content"
                            contentEditable
                            onInput={handleInput}
                            onBlur={handleBlur}
                            onKeyDown={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            suppressContentEditableWarning
                        />
                        {!localContent && !content && (
                            <div className="text-editor-placeholder">Input text or edit generation results...</div>
                        )}
                    </>
                )}
            </div>

            {/* Expanded Portal View */}
            {isExpanded && ReactDOM.createPortal(
                <div className="text-editor-overlay">
                    <div className="text-editor-node expanded" onMouseDown={(e) => e.stopPropagation()}>
                        <TextEditorToolbar
                            onExecCommand={execCommand}
                            onToggleExpand={toggleExpand}
                            isExpanded={isExpanded}
                            preventNativeDrag={preventNativeDrag}
                        />
                        <div
                            ref={contentRef}
                            className="text-editor-content"
                            contentEditable
                            onInput={handleInput}
                            onBlur={handleBlur}
                            onKeyDown={(e) => e.stopPropagation()}
                            suppressContentEditableWarning
                        // Removed dangerouslySetInnerHTML to properly handle contentEditable
                        />
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};
