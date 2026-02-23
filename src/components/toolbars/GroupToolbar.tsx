import React, { useEffect, useRef, useState } from 'react';
import './GroupToolbar.css';

interface GroupToolbarProps {
  x: number;
  y: number;
  isRunning?: boolean;
  runProgress?: { completed: number; total: number; label: string };
  onFitSelection?: () => void;
  onLayoutGrid?: () => void;
  onLayoutHorizontal?: () => void;
  onLayoutVertical?: () => void;
  onRunGroup?: () => void;
  onStopGroup?: () => void;
  onCreateWorkflow?: () => void;
  onUpdateWorkflow?: () => void;
  /** If the group was created from a workflow, this is the workflow ID */
  workflowId?: string;
  onUngroup?: () => void;
  onColorChange?: (color: string) => void;
  initialColor?: string;
}

const GROUP_COLORS = [
  { value: 'transparent', label: 'Default' },
  { value: '#ef4444', label: 'Red' },     // red-500
  { value: '#f97316', label: 'Orange' },  // orange-500
  { value: '#eab308', label: 'Yellow' },  // yellow-500
  { value: '#22c55e', label: 'Green' },   // green-500
  { value: '#14b8a6', label: 'Teal' },    // teal-500
  { value: '#3b82f6', label: 'Blue' },    // blue-500
  { value: '#a855f7', label: 'Purple' },  // purple-500
  { value: '#ec4899', label: 'Pink' },    // pink-500
];

export const GroupToolbar: React.FC<GroupToolbarProps> = ({
  x,
  y,
  isRunning = false,
  runProgress,
  onFitSelection,
  onLayoutGrid,
  onLayoutHorizontal,
  onLayoutVertical,
  onRunGroup,
  onStopGroup,
  onCreateWorkflow,
  onUpdateWorkflow,
  workflowId,
  onUngroup,
  onColorChange,
  initialColor,
}) => {
  const [open, setOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open && !colorOpen) return;
    const onDocMouseDown = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (rootRef.current.contains(e.target as Node)) return;
      setOpen(false);
      setColorOpen(false);
    };
    window.addEventListener('mousedown', onDocMouseDown);
    return () => window.removeEventListener('mousedown', onDocMouseDown);
  }, [open, colorOpen]);

  return (
    <div
      ref={rootRef}
      className="group-toolbar"
      style={{ left: x, top: y }}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="group-toolbar-layout-wrap">
        <button
          className="group-toolbar-btn"
          onClick={() => {
            setColorOpen(!colorOpen);
            setOpen(false);
          }}
          title="Background Color"
        >
          <div className="group-toolbar-color-icon" style={{ background: initialColor || 'rgba(255,255,255,0.2)' }} />
        </button>
        {colorOpen && (
          <div className="group-toolbar-menu group-toolbar-color-menu">
            {GROUP_COLORS.map(color => (
              <button
                key={color.value}
                className={`group-toolbar-color-item ${initialColor === color.value ? 'active' : ''}`}
                onClick={() => {
                  onColorChange?.(color.value);
                  setColorOpen(false);
                }}
                title={color.label}
              >
                <div
                  className="group-toolbar-color-swatch"
                  style={{
                    backgroundColor: color.value === 'transparent' ? '#222' : color.value,
                    backgroundImage: color.value === 'transparent'
                      ? 'linear-gradient(45deg, #444 25%, transparent 25%, transparent 75%, #444 75%, #444), linear-gradient(45deg, #444 25%, transparent 25%, transparent 75%, #444 75%, #444)'
                      : undefined,
                    backgroundSize: color.value === 'transparent' ? '6px 6px' : undefined,
                    backgroundPosition: color.value === 'transparent' ? '0 0, 3px 3px' : undefined
                  }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="group-toolbar-layout-wrap">
        <button className="group-toolbar-btn" onClick={() => {
          setOpen(!open);
          setColorOpen(false);
        }}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="1.6" y="1.8" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
            <rect x="7.8" y="1.8" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
            <rect x="1.6" y="8.2" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
            <rect x="7.8" y="8.2" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        </button>
        {open && (
          <div className="group-toolbar-menu">
            <button
              className="group-toolbar-menu-item"
              onClick={() => {
                onLayoutGrid?.();
                setOpen(false);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <rect x="1.6" y="1.8" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
                <rect x="7.8" y="1.8" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
                <rect x="1.6" y="8.2" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
                <rect x="7.8" y="8.2" width="4.6" height="3.8" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              <span>Grid Layout</span>
            </button>
            <button
              className="group-toolbar-menu-item"
              onClick={() => {
                onLayoutHorizontal?.();
                setOpen(false);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="2.7" cy="7" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <circle cx="7" cy="3.8" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <circle cx="11.3" cy="7" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <path d="M3.9 6.3L5.9 4.5" stroke="currentColor" strokeWidth="1.1" />
                <path d="M8.1 4.5L10.1 6.3" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              <span>Horizontal Layout</span>
            </button>
            <button
              className="group-toolbar-menu-item"
              onClick={() => {
                onLayoutVertical?.();
                setOpen(false);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="2.7" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <circle cx="3.8" cy="7" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <circle cx="7" cy="11.3" r="1.25" stroke="currentColor" strokeWidth="1.1" />
                <path d="M6.3 3.9L4.5 5.9" stroke="currentColor" strokeWidth="1.1" />
                <path d="M4.5 8.1L6.3 10.1" stroke="currentColor" strokeWidth="1.1" />
              </svg>
              <span>Vertical Layout</span>
            </button>
          </div>
        )}
      </div>
      <div className="group-toolbar-divider" />
      <button className="group-toolbar-btn" onClick={onFitSelection} title="聚焦分组">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        </svg>
        <span>Focus</span>
      </button>
      <button
        className={`group-toolbar-btn ${isRunning ? 'running' : ''}`}
        onClick={isRunning ? onStopGroup : onRunGroup}
      >
        {isRunning ? (
          <>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <rect x="3.5" y="3.5" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <span>Stop</span>
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4 3L10.5 7L4 11V3Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span>Run Group</span>
          </>
        )}
      </button>
      {isRunning && runProgress && (
        <div className="group-toolbar-progress">
          <span>{runProgress.completed}/{runProgress.total}</span>
        </div>
      )}
      <button className="group-toolbar-btn" onClick={workflowId ? onUpdateWorkflow : onCreateWorkflow}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          {workflowId ? (
            <>
              <rect x="1.8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <rect x="8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <rect x="4.9" y="8.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <path d="M4.2 6.8L5.2 7.8L6.8 5.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <rect x="1.8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <rect x="8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <rect x="4.9" y="8.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
              <path d="M6 5.4L7 8.2L8 5.4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
            </>
          )}
        </svg>
        <span>{workflowId ? 'Update Workflow' : 'Create Workflow'}</span>
      </button>
      <button className="group-toolbar-btn" onClick={onUngroup}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="1.8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
          <rect x="8" y="2.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
          <rect x="4.9" y="8.2" width="4.2" height="3.2" rx="0.8" stroke="currentColor" strokeWidth="1.1" />
          <path d="M6 5.4H8" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
        <span>Ungroup</span>
      </button>
    </div>
  );
};
