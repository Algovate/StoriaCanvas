import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { LineStyle } from '@/types';
import './Toolbar.css';

interface ToolbarProps {
  onAddImageGen?: () => void;
  onAddVideoGen?: () => void;
  onAddTextGen?: () => void;
  onAddTextEditor?: () => void;
  onAddStoryboard?: () => void;
  onAddCharacter?: () => void;
  onAddScene?: () => void; // New prop
  onAddAudioDisplay?: () => void;
  onUploadMedia?: () => void;
  onAddTable?: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;

  lineStyle: LineStyle;
  onLineStyleChange: (style: LineStyle) => void;
  onToggleAnimation?: () => void;
  isAnimated?: boolean;
  snapEnabled?: boolean;
  snapThreshold?: number;
  onToggleSnap?: () => void;
  onSnapThresholdChange?: (threshold: number) => void;
  onOpenApiSettings?: () => void;
  onSaveCanvas?: () => void;
  onOpenCanvas?: () => void;
  onOpenAssetsLibrary?: (initialTab?: 'public' | 'my') => void;
  onOpenHistory?: () => void;
  onOpenWorkflowLibrary?: () => void;
  onOpenMenu?: () => void;

  panelOpen?: boolean;
  onPanelOpenChange?: (open: boolean) => void;
  panelPosition?: { x: number; y: number } | null;
}

interface MenuItem {
  key: string;
  label: string;
  desc?: string;
  onClick?: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  onAddImageGen,
  onAddVideoGen,
  onAddTextGen,
  onAddTextEditor,
  onAddStoryboard,
  onAddCharacter,
  onAddScene, // New prop
  onAddAudioDisplay,
  onUploadMedia,
  onAddTable,
  onZoomIn,
  onZoomOut,
  onResetView,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,

  lineStyle,
  onLineStyleChange,
  onToggleAnimation,
  isAnimated = false,
  snapEnabled = false,
  // snapThreshold = 20,
  onToggleSnap,
  // onSnapThresholdChange,
  onOpenApiSettings,
  onSaveCanvas,
  onOpenCanvas,
  onOpenAssetsLibrary,
  onOpenHistory,
  onOpenWorkflowLibrary,

  panelOpen: externalPanelOpen,
  onPanelOpenChange,
  panelPosition,
}) => {
  const [internalPanelOpen, setInternalPanelOpen] = useState(false);
  const isPanelOpen = externalPanelOpen !== undefined ? externalPanelOpen : internalPanelOpen;

  const onPanelOpenChangeRef = useRef(onPanelOpenChange);
  useEffect(() => {
    onPanelOpenChangeRef.current = onPanelOpenChange;
  }, [onPanelOpenChange]);

  const setPanelOpen = useCallback((open: boolean) => {
    if (onPanelOpenChangeRef.current) {
      onPanelOpenChangeRef.current(open);
    } else {
      setInternalPanelOpen(open);
    }
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);
  const railRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isPanelOpen && !menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (railRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setPanelOpen(false);
      setMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [isPanelOpen, menuOpen, setPanelOpen]);

  const addNodes = useMemo<MenuItem[]>(
    () => [
      {
        key: 'text-gen',
        label: 'Text',
        desc: 'Generate structured text',
        onClick: onAddTextGen,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M5 7H21M5 12H16M5 17H18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M18 11L19.4 13.5L22 14.9L19.4 16.3L18 18.8L16.6 16.3L14 14.9L16.6 13.5L18 11Z" fill="currentColor" />
          </svg>
        ),
      },
      {
        key: 'text-editor',
        label: 'Text Editor',
        desc: 'Rich text editor',
        onClick: onAddTextEditor,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M4 6h18M4 12h12M4 18h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M14 4L12 22" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
          </svg>
        ),
      },
      {
        key: 'image',
        label: 'Image',
        desc: 'Generate images with AI',
        onClick: onAddImageGen,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <rect x="4" y="5" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="10" cy="11" r="2" fill="currentColor" />
            <path d="M6 18L11 13L14 15.5L19 10.5L21 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        key: 'video',
        label: 'Video',
        desc: 'Generate videos with AI',
        onClick: onAddVideoGen,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M20 8L15 11V8H6V18H15V15L20 18V8Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        key: 'table',
        label: 'Table',
        desc: 'Structured rows and columns',
        onClick: onAddTable,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <rect x="4.5" y="5.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M4.5 10.5H21.5M4.5 15.5H21.5M10.3 5.5V20.5M15.7 5.5V20.5" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        ),
      },
      {
        key: 'storyboard',
        label: 'Storyboard',
        desc: 'Shot table + creative cards',
        onClick: onAddStoryboard,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <rect x="4.5" y="5" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M4.5 10.5H21.5M10.2 10.5V21M15.8 10.5V21" stroke="currentColor" strokeWidth="1.6" />
            <circle cx="7.3" cy="7.7" r="0.9" fill="currentColor" />
            <circle cx="10.1" cy="7.7" r="0.9" fill="currentColor" />
          </svg>
        ),
      },
      {
        key: 'character',
        label: 'Character',
        desc: 'Add character from library',
        onClick: onAddCharacter,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M13 13C15.2091 13 17 11.2091 17 9C17 6.79086 15.2091 5 13 5C10.7909 5 9 6.79086 9 9C9 11.2091 10.7909 13 13 13Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6 21V19C6 16.7909 7.79086 15 10 15H16C18.2091 15 20 16.7909 20 19V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        key: 'scene',
        label: 'Scene',
        desc: 'Add scene from library',
        onClick: onAddScene,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M4 18L9 12L13 16L17 11L22 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="8" r="2" stroke="currentColor" strokeWidth="1.8" />
            <path d="M3 20H23" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        key: 'audio',
        label: 'Audio',
        desc: 'Upload and play audio',
        onClick: onAddAudioDisplay,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M16 6V15.5C16 17.43 14.43 19 12.5 19C10.57 19 9 17.43 9 15.5C9 13.57 10.57 12 12.5 12C13.39 12 14.2 12.33 14.82 12.87V8.8L19 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ),
      },
    ],
    [onAddTextGen, onAddTextEditor, onAddImageGen, onAddVideoGen, onAddTable, onAddStoryboard, onAddCharacter, onAddScene, onAddAudioDisplay]
  );

  const addSources = useMemo<MenuItem[]>(
    () => [
      {
        key: 'upload',
        label: 'Upload',
        desc: 'Import image, video or audio files',
        onClick: onUploadMedia,
        icon: (
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <path d="M13 16V7M13 7L9.5 10.5M13 7L16.5 10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6 17V19C6 20.1 6.9 21 8 21H18C19.1 21 20 20.1 20 19V17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ),
      },
    ],
    [onUploadMedia]
  );

  const menuActions = useMemo<MenuItem[]>(
    () => [
      {
        key: 'open',
        label: 'Open Canvas',
        onClick: onOpenCanvas,
        icon: (
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M4.5 16.5V7.5C4.5 6.67 5.17 6 6 6H9L10.3 7.4H16C16.83 7.4 17.5 8.07 17.5 8.9V16.5H4.5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M9.2 12.2L11 10.4L12.8 12.2M11 15V10.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      },
      {
        key: 'save',
        label: 'Save Canvas',
        onClick: onSaveCanvas,
        icon: (
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M5 6.2C5 5.54 5.54 5 6.2 5H14.2L17 7.8V15.8C17 16.46 16.46 17 15.8 17H6.2C5.54 17 5 16.46 5 15.8V6.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M8 5V9H14V6.8L12.2 5H8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M8.5 13.2H13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        key: 'api',
        label: 'API Settings',
        onClick: onOpenApiSettings,
        icon: (
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <path d="M10.98 16.5C14.35 16.5 17.08 14.06 17.08 11.05C17.08 8.04 14.35 5.6 10.98 5.6C7.61 5.6 4.88 8.04 4.88 11.05C4.88 11.88 5.09 12.67 5.46 13.36L4.5 16.2L7.58 15.37C8.54 16.07 9.73 16.5 10.98 16.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          </svg>
        ),
      },
    ],
    [onOpenCanvas, onSaveCanvas, onOpenApiSettings]
  );

  const handleMenuClick = (item: MenuItem) => {
    if (item.disabled) return;
    item.onClick?.();
    setPanelOpen(false);
    setMenuOpen(false);
  };

  const renderMenuList = (items: MenuItem[]) => (
    <div className="dock-panel-list">
      {items.map(item => (
        <button
          key={item.key}
          className={`dock-panel-item ${item.disabled ? 'disabled' : ''}`}
          onClick={() => handleMenuClick(item)}
          disabled={item.disabled}
          title={item.desc}
        >
          <span className="dock-panel-item-icon">{item.icon}</span>
          <span className="dock-panel-item-main">
            <span className="dock-panel-item-row">
              <span className="dock-panel-item-label">{item.label}</span>
            </span>
            {/* item.desc && <span className="dock-panel-item-desc">{item.desc}</span> */}
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <>
      <div className="dock-toolbar" ref={railRef}>
        <button
          className={`dock-main-btn ${isPanelOpen ? 'open' : ''}`}
          onClick={() => {
            setPanelOpen(!isPanelOpen);
            setMenuOpen(false);
          }}
          title={isPanelOpen ? 'Close menu' : 'Add nodes'}
        >
          {isPanelOpen ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )}
        </button>

        <div className="dock-icons">
          <button
            className="dock-icon-btn"
            onClick={() => onOpenAssetsLibrary?.('public')}
            title="Assets Library"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <rect x="3" y="3" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor" />
              <path d="M21 15L16 10L5 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            className="dock-icon-btn"
            onClick={onOpenHistory}
            title="History"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M11 5V11L15 13.66M20 11C20 15.9706 15.9706 20 11 20C6.02944 20 2 15.9706 2 11C2 6.02944 6.02944 2 11 2C15.9706 2 20 6.02944 20 11Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button className="dock-icon-btn" onClick={onOpenWorkflowLibrary} title="Workflow Library">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <rect x="3" y="6" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <rect x="13" y="6" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <rect x="8" y="14" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.6" />
              <path d="M9 9H13" stroke="currentColor" strokeWidth="1.4" />
              <path d="M6 12V17H8" stroke="currentColor" strokeWidth="1.4" />
              <path d="M16 12V17H14" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>





          <div className="dock-divider" />

          <button className="dock-icon-btn" onClick={onZoomOut} title="Zoom Out">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M5 11H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <button className="dock-icon-btn" onClick={onResetView} title="Reset View">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <rect x="5" y="5" width="12" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="11" cy="11" r="1.5" fill="currentColor" />
            </svg>
          </button>

          <button className="dock-icon-btn" onClick={onZoomIn} title="Zoom In">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M11 5V17M5 11H17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <div className="dock-divider" />

          <button
            className="dock-icon-btn"
            onClick={() => onLineStyleChange(lineStyle === 'bezier' ? 'solid' : 'bezier')}
            title="Toggle Line Style"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              {lineStyle === 'bezier' ? (
                <path d="M4 14C8 14 8 8 12 8C16 8 16 14 20 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M4 18L18 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>

          <button
            className={`dock-icon-btn ${isAnimated ? 'active' : ''}`}
            onClick={onToggleAnimation}
            title="Toggle Animation"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M11 2L11 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M11 16L11 20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M4.6 4.6L7.4 7.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M14.6 14.6L17.4 17.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M2 11L6 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M16 11L20 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M4.6 17.4L7.4 14.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M14.6 7.4L17.4 4.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <button
            className={`dock-icon-btn ${snapEnabled ? 'active' : ''}`}
            onClick={onToggleSnap}
            title="Toggle Snap"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M5 5h4v4h-4z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M5 5l2 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M17 5h-4v4h4z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M17 5l-2 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M5 17h4v-4h-4z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M5 17l2 -2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M17 17h-4v-4h4z" stroke="currentColor" strokeWidth="1.8" />
              <path d="M17 17l-2 -2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          {/* Removed API, Save, Open buttons */}

          <button className="dock-icon-btn" onClick={onUndo} disabled={!canUndo} title="Undo">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M9 14L4 9L9 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 9H15C18 9 19 13 19 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <button className="dock-icon-btn" onClick={onRedo} disabled={!canRedo} title="Redo">
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M13 14L18 9L13 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M18 9H7C4 9 3 13 3 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <div className="dock-divider" />

          <button
            className={`dock-icon-btn ${menuOpen ? 'active' : ''}`}
            onClick={() => {
              setMenuOpen(prev => !prev);
              setPanelOpen(false);
            }}
            title="Menu"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
              <path d="M3 12h18M3 6h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="dock-divider" />
        <div className="dock-avatar" title="Profile" />
      </div>

      {isPanelOpen && (
        <div
          className="dock-panel"
          ref={panelRef}
          style={
            panelPosition
              ? { left: panelPosition.x, top: panelPosition.y }
              : undefined
          }
        >
          <div className="dock-panel-title">Add Nodes</div>
          {renderMenuList(addNodes)}

          <div className="dock-panel-subtitle">Add Source</div>
          {renderMenuList(addSources)}
        </div>
      )}

      {menuOpen && (
        <div className="dock-panel menu-panel" ref={menuRef} style={{ bottom: '80px', top: 'auto', maxHeight: 'none' }}>
          <div className="dock-panel-title">Canvas</div>
          {renderMenuList(menuActions)}
        </div>
      )}
    </>
  );
};
