import React, { useEffect, useRef } from 'react';
import './NodeContextMenu.css';

interface NodeContextMenuProps {
  isOpen: boolean;
  x: number;
  y: number;
  canPaste: boolean;
  onClose: () => void;
  onCreateAsset: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onCopyToClipboard: () => void;
}

export const NodeContextMenu: React.FC<NodeContextMenuProps> = ({
  isOpen,
  x,
  y,
  canPaste,
  onClose,
  onCreateAsset,
  onCopy,
  onPaste,
  onDuplicate,
  onDelete,
  onCopyToClipboard,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      onClose();
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      className="node-context-menu"
      style={{ left: x, top: y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button className="node-context-menu-item prominent" onClick={onCreateAsset}>Create Asset</button>
      <button className="node-context-menu-item" onClick={onCopy}>Copy</button>
      <button className="node-context-menu-item" onClick={onPaste} disabled={!canPaste}>Paste</button>
      <button className="node-context-menu-item" onClick={onDuplicate}>Duplicate</button>
      <button className="node-context-menu-item danger" onClick={onDelete}>Delete</button>
      <button className="node-context-menu-item" onClick={onCopyToClipboard}>Copy to clipboard</button>
    </div>
  );
};
