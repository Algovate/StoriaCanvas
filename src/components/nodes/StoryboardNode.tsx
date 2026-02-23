import React, { useMemo, useState } from 'react';
import { StoryboardColumnKey, StoryboardShot, StoryboardViewMode } from '../../types';
import { StoryboardCreativeView } from './StoryboardCreativeView';
import { ClapperboardIcon, FieldsIcon, VideoGenIcon } from './StoryboardIcons';
import { StoryboardStripView } from './StoryboardStripView';
import { useStoryboardShots } from './useStoryboardShots';
import { exportShotsAsJSON, exportShotsAsCSV, exportShotsAsMarkdown } from './storyboardExport';
import { STORYBOARD_COLUMNS, stopAndRun, stopPointerDown } from './storyboardUtils';
import './StoryboardNode.css';

interface StoryboardNodeProps {
  shots?: StoryboardShot[];
  viewMode?: StoryboardViewMode;
  visibleColumns?: StoryboardColumnKey[];
  onChange?: (updates: {
    shots?: StoryboardShot[];
    viewMode?: StoryboardViewMode;
    columns?: StoryboardColumnKey[];
  }) => void;
  onCreateVideoNode?: (shot: StoryboardShot) => void;
  onBatchCreateVideoNodes?: (shots: StoryboardShot[]) => void;
}

export const StoryboardNode: React.FC<StoryboardNodeProps> = ({
  shots,
  viewMode = 'default',
  visibleColumns,
  onChange,
  onCreateVideoNode,
  onBatchCreateVideoNodes,
}) => {
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [batchConfirmOpen, setBatchConfirmOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const {
    normalizedShots,
    totalDuration,
    sceneCount,
    updateShot,
    addShot,
    removeShot,
    duplicateShot,
    moveShot,
    handleUploadFrame,
    resetAllShots,
  } = useStoryboardShots(shots, onChange);

  const activeColumns = useMemo<StoryboardColumnKey[]>(
    () =>
      visibleColumns && visibleColumns.length > 0
        ? visibleColumns
        : STORYBOARD_COLUMNS.map((c) => c.key),
    [visibleColumns],
  );

  const toggleColumn = (key: StoryboardColumnKey) => {
    const next = activeColumns.includes(key)
      ? activeColumns.filter((c) => c !== key)
      : [...activeColumns, key];
    if (next.length === 0) return;
    onChange?.({ columns: next });
  };

  const handleExport = (format: 'json' | 'csv' | 'markdown') => {
    const exportFn = { json: exportShotsAsJSON, csv: exportShotsAsCSV, markdown: exportShotsAsMarkdown }[format];
    exportFn(normalizedShots);
    setExportOpen(false);
  };

  const handleReset = () => {
    resetAllShots();
    setResetConfirmOpen(false);
  };

  /* ── Render ── */

  return (
    <div className="storyboard-node">
      {/* Header */}
      <div className="storyboard-node-head">
        <div className="storyboard-node-title-group">
          <ClapperboardIcon />
          <span className="storyboard-node-title">Storyboard</span>
          <span className="storyboard-shot-count">
            {normalizedShots.length} shot{normalizedShots.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="storyboard-node-head-actions">
          {/* Fields popover (default view only) */}
          {viewMode === 'default' && (
            <div className="storyboard-fields-wrap">
              <button
                className="storyboard-fields-btn"
                onMouseDown={stopPointerDown}
                onClick={(e) => stopAndRun(e, () => setColumnsOpen((p) => !p))}
              >
                <FieldsIcon />
                Fields
              </button>
              {columnsOpen && (
                <div className="storyboard-fields-popover" onMouseDown={stopPointerDown}>
                  {STORYBOARD_COLUMNS.map((col) => (
                    <label key={col.key} className="storyboard-fields-option">
                      <input
                        type="checkbox"
                        checked={activeColumns.includes(col.key)}
                        onChange={() => toggleColumn(col.key)}
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* View toggle */}
          <div className="storyboard-node-view-toggle">
            <button
              className={`storyboard-node-view-btn ${viewMode === 'default' ? 'active' : ''}`}
              onMouseDown={stopPointerDown}
              onClick={(e) => stopAndRun(e, () => onChange?.({ viewMode: 'default' }))}
            >
              Default
            </button>
            <button
              className={`storyboard-node-view-btn ${viewMode === 'creative' ? 'active' : ''}`}
              onMouseDown={stopPointerDown}
              onClick={(e) => stopAndRun(e, () => onChange?.({ viewMode: 'creative' }))}
            >
              Creative
            </button>
          </div>
        </div>
      </div>

      {/* Batch generate button */}
      {onBatchCreateVideoNodes && (
        <div className="storyboard-batch-bar" onMouseDown={stopPointerDown}>
          <button
            className="storyboard-batch-btn"
            onClick={(e) => stopAndRun(e, () => setBatchConfirmOpen((p) => !p))}
          >
            <VideoGenIcon />
            Batch Generate ({normalizedShots.length} shots)
          </button>
          {batchConfirmOpen && (
            <div className="storyboard-batch-popover">
              <p>Create <strong>{normalizedShots.length}</strong> video-gen node{normalizedShots.length !== 1 ? 's' : ''} on canvas?</p>
              <div className="storyboard-batch-popover-actions">
                <button
                  className="storyboard-batch-confirm"
                  onClick={(e) => {
                    stopAndRun(e, () => {
                      onBatchCreateVideoNodes(normalizedShots);
                      setBatchConfirmOpen(false);
                    });
                  }}
                >
                  Confirm
                </button>
                <button
                  className="storyboard-batch-cancel"
                  onClick={(e) => stopAndRun(e, () => setBatchConfirmOpen(false))}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View body */}
      {viewMode === 'default' ? (
        <StoryboardStripView
          shots={normalizedShots}
          visibleColumns={activeColumns}
          onUploadFrame={handleUploadFrame}
          onUpdateShot={updateShot}
          onRemoveShot={removeShot}
          onDuplicateShot={duplicateShot}
          onMoveShot={moveShot}
          onCreateVideoNode={onCreateVideoNode}
        />
      ) : (
        <StoryboardCreativeView
          shots={normalizedShots}
          onUpdateShot={updateShot}
          onRemoveShot={removeShot}
          onUploadFrame={handleUploadFrame}
          onDuplicateShot={duplicateShot}
          onMoveShot={moveShot}
          onCreateVideoNode={onCreateVideoNode}
        />
      )}

      {/* Mini-timeline */}
      {normalizedShots.length > 1 && totalDuration > 0 && (
        <div className="storyboard-mini-timeline" onMouseDown={stopPointerDown}>
          {normalizedShots.map((shot) => (
            <div
              key={shot.id}
              className="storyboard-mini-segment"
              style={{ flex: shot.durationSeconds / totalDuration }}
              title={`#${shot.shotNumber} ${shot.sceneLabel} (${shot.durationSeconds}s)`}
            >
              <span className="storyboard-mini-label">#{shot.shotNumber}</span>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="storyboard-node-foot">
        <div className="storyboard-foot-stats">
          <span className="storyboard-foot-stat">{totalDuration}s total</span>
          <span className="storyboard-foot-stat">{sceneCount} scene{sceneCount !== 1 ? 's' : ''}</span>
        </div>
        <div className="storyboard-foot-actions">
          {/* Export dropdown */}
          <div className="storyboard-export-wrap" onMouseDown={stopPointerDown}>
            <button
              className="storyboard-foot-btn"
              onClick={(e) => stopAndRun(e, () => setExportOpen((p) => !p))}
              title="Export storyboard"
            >
              ↓ Export
            </button>
            {exportOpen && (
              <div className="storyboard-export-popover">
                <button className="storyboard-export-option" onClick={(e) => stopAndRun(e, () => handleExport('json'))}>JSON</button>
                <button className="storyboard-export-option" onClick={(e) => stopAndRun(e, () => handleExport('csv'))}>CSV</button>
                <button className="storyboard-export-option" onClick={(e) => stopAndRun(e, () => handleExport('markdown'))}>Markdown</button>
              </div>
            )}
          </div>

          {/* Reset */}
          <div className="storyboard-reset-wrap" onMouseDown={stopPointerDown}>
            {resetConfirmOpen ? (
              <>
                <button
                  className="storyboard-foot-btn storyboard-reset-confirm"
                  onClick={(e) => stopAndRun(e, handleReset)}
                >
                  Confirm Reset
                </button>
                <button
                  className="storyboard-foot-btn"
                  onClick={(e) => stopAndRun(e, () => setResetConfirmOpen(false))}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                className="storyboard-foot-btn storyboard-reset-btn"
                onClick={(e) => stopAndRun(e, () => setResetConfirmOpen(true))}
                title="Clear all shots"
              >
                ⟲ Reset
              </button>
            )}
          </div>

          <button
            className="storyboard-add-btn"
            onMouseDown={stopPointerDown}
            onClick={(e) => stopAndRun(e, addShot)}
          >
            + Add Shot
          </button>
        </div>
      </div>
    </div>
  );
};
