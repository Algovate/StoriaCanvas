import React from 'react';
import { CanvasItem } from '@/types';
import './ContextToolbar.css';

interface ContextToolbarProps {
  x: number;
  y: number;
  placement?: 'above' | 'below';
  selectedItems: CanvasItem[];
  onDuplicate: () => void;
  onDelete: () => void;
  onBringToFront: () => void;
  onFitSelection: () => void;
  onFullscreen?: () => void;
  onEdit?: () => void;
  onCreateAsset?: () => void;
  onAlignLeft?: () => void;
  onAlignCenter?: () => void;
  onAlignRight?: () => void;
  onAlignTop?: () => void;
  onAlignMiddle?: () => void;
  onAlignBottom?: () => void;
  onDistributeHorizontal?: () => void;
  onDistributeVertical?: () => void;
  onClearVideoInput?: () => void;
  canGroup?: boolean;
  canUngroup?: boolean;
  onGroup?: () => void;
  onUngroup?: () => void;
}

export const ContextToolbar: React.FC<ContextToolbarProps> = ({
  x,
  y,
  placement = 'above',
  selectedItems,
  onDuplicate,
  onDelete,
  onBringToFront,
  onFitSelection,
  onFullscreen,
  onCreateAsset,
  onAlignLeft,
  onAlignCenter,
  onAlignRight,
  onAlignTop,
  onAlignMiddle,
  onAlignBottom,
  onDistributeHorizontal,
  onDistributeVertical,
  onClearVideoInput,
  onEdit,
  canGroup = false,
  canUngroup = false,
  onGroup,
  onUngroup,
}) => {
  const isSingle = selectedItems.length === 1;
  const isMulti = selectedItems.length > 1;
  const single = isSingle ? selectedItems[0] : undefined;
  const showGroup = !!onGroup && isMulti;
  const showUngroup = !!onUngroup && canUngroup;

  const showEdit = isSingle && onEdit && (
    (single?.type === 'character' && !!single.characterId) ||
    (single?.type === 'scene' && !!single.sceneId)
  );

  const canClearVideoInput =
    single?.type === 'video-gen' &&
    !!(
      (single.inputImages && single.inputImages.length > 0) ||
      single.videoFirstFrameUrl ||
      single.videoLastFrameUrl ||
      (single.videoReferenceImageUrls && single.videoReferenceImageUrls.length > 0)
    );

  return (
    <div
      className={`context-toolbar context-toolbar-${placement}`}
      style={{
        left: x,
        top: y,
      }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {showEdit && (
        <button className="context-tool-btn" onClick={onEdit} title="编辑">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      )}

      <button className="context-tool-btn" onClick={onDuplicate} title="复制">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      </button>

      <button className="context-tool-btn" onClick={onBringToFront} title="置顶">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>

      <button className="context-tool-btn" onClick={onFitSelection} title="聚焦">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
        </svg>
      </button>

      {isSingle && onFullscreen && (
        <button className="context-tool-btn" onClick={onFullscreen} title="全屏">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
          </svg>
        </button>
      )}

      {isSingle && onCreateAsset && (
        <button className="context-tool-btn" onClick={onCreateAsset} title="创建资产">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </button>
      )}

      {showGroup && (
        <button className="context-tool-btn" onClick={onGroup} title="分组" disabled={!canGroup}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2H2v10h10V2zM22 12h-10v10h10V12zM12 12H2v10h10V12zM22 2h-10v10h10V2z" />
          </svg>
        </button>
      )}

      {showUngroup && (
        <button className="context-tool-btn" onClick={onUngroup} title="解组" disabled={!canUngroup}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2H2v10h10V2zM22 12h-10v10h10V12zM12 12H2v10h10V12zM22 2h-10v10h10V2zM7 7h10v10H7z" opacity="0.3" />
            <path d="M12 2H2v10h10V2zM22 12h-10v10h10V12zM12 12H2v10h10V12zM22 2h-10v10h10V2z" />
          </svg>
        </button>
      )}

      {isMulti && (
        <>
          <div className="context-tool-divider" />
          <button className="context-tool-btn" onClick={onAlignLeft} title="左对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 2v20M20 7H8M20 12H8M20 17H8" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onAlignCenter} title="水平居中对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M20 7H4M18 12H6M20 17H4" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onAlignRight} title="右对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 2v20M4 7h12M4 12h12M4 17h12" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onAlignTop} title="顶对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 4H2M7 20V8M12 20V8M17 20V8" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onAlignMiddle} title="垂直居中对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12h20M7 20V4M12 18V6M17 20V4" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onAlignBottom} title="底对齐">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 20H2M7 4v12M12 4v12M17 4v12" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onDistributeHorizontal} title="水平分布">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="4" height="14" rx="1" />
              <rect x="18" y="5" width="4" height="14" rx="1" />
              <path d="M12 5v14" />
            </svg>
          </button>

          <button className="context-tool-btn" onClick={onDistributeVertical} title="垂直分布">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="2" width="14" height="4" rx="1" />
              <rect x="5" y="18" width="14" height="4" rx="1" />
              <path d="M5 12h14" />
            </svg>
          </button>
        </>
      )}
      {canClearVideoInput && onClearVideoInput && (
        <button className="context-tool-btn" onClick={onClearVideoInput} title="清除输入参考图">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
      <button className="context-tool-btn danger" onClick={onDelete} title="删除">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <line x1="10" y1="11" x2="10" y2="17" />
          <line x1="14" y1="11" x2="14" y2="17" />
        </svg>
      </button>
    </div>
  );
};
