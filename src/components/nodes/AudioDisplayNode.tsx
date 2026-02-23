import React, { useRef } from 'react';
import './AudioDisplayNode.css';

interface AudioDisplayNodeProps {
  id: string;
  title?: string;
  url?: string;
  prompt?: string;
  sourceId?: string;
  duration?: number;
  onUploadAudio?: (file: File) => void;
}

export const AudioDisplayNode: React.FC<AudioDisplayNodeProps> = ({
  id: _id,
  title = 'Audio',
  url,
  prompt,
  sourceId,
  duration,
  onUploadAudio,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (file) onUploadAudio?.(file);
    e.target.value = '';
  };

  return (
    <div className="audio-display-node">
      <div className="audio-display-preview-title">{title}</div>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="audio-display-preview-frame">
        <div className="audio-display-actions">
          <button
            className="audio-display-action-btn"
            onClick={handleUploadClick}
            title="上传音频"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 9V3M7 3L4.5 5.5M7 3L9.5 5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.5 9.5V10.5C2.5 11.328 3.172 12 4 12H10C10.828 12 11.5 11.328 11.5 10.5V9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className="audio-display-content">
          {url ? (
            <audio
              src={url}
              className="audio-display-player"
              controls
              preload="metadata"
              onDragStart={(e) => e.preventDefault()}
            />
          ) : (
            <div className="audio-display-empty">暂无音频，点击上传</div>
          )}
        </div>
      </div>

      {(prompt || duration || sourceId) && (
        <div className="audio-display-meta">
          {!!prompt && <span className="audio-display-meta-item">{prompt}</span>}
          {!!duration && <span className="audio-display-meta-item">{duration}s</span>}
          {!!sourceId && <span className="audio-display-meta-item">AI生成</span>}
        </div>
      )}
    </div>
  );
};
