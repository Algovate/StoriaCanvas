import React from 'react';

interface AssetFormFieldProps {
  label: string;
  value: string;
  multiline?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

interface MediaPreviewProps {
  kind: 'image' | 'video' | 'audio';
  url?: string;
  emptyText: string;
}

interface AssetEditorLayoutProps {
  mediaUrl?: string;
  mediaAlt: string;
  emptyText: string;
  children: React.ReactNode;
}

interface RichTextFullscreenProps {
  contentRef: React.RefObject<HTMLDivElement>;
  content: string;
  onContentChange: (value: string) => void;
  onContentCommit: (value: string) => void;
}

interface ShapeFullscreenProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export const AssetFormField: React.FC<AssetFormFieldProps> = ({
  label,
  value,
  multiline = false,
  onChange,
  onBlur,
}) => (
  <label className="node-fullscreen-form-field">
    <span>{label}</span>
    {multiline ? (
      <textarea
        className="node-fullscreen-form-input node-fullscreen-form-textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
    ) : (
      <input
        className="node-fullscreen-form-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
    )}
  </label>
);

export const MediaPreview: React.FC<MediaPreviewProps> = ({ kind, url, emptyText }) => {
  if (!url) return <div className="node-fullscreen-empty">{emptyText}</div>;

  if (kind === 'image') {
    return (
      <img
        src={url}
        alt="fullscreen media"
        className="node-fullscreen-media"
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
      />
    );
  }

  if (kind === 'video') {
    return (
      <video
        src={url}
        className="node-fullscreen-media"
        controls
        autoPlay
        preload="metadata"
        onDragStart={(e) => e.preventDefault()}
      />
    );
  }

  return (
    <audio
      src={url}
      className="node-fullscreen-media"
      controls
      autoPlay
      preload="metadata"
      onDragStart={(e) => e.preventDefault()}
    />
  );
};

export const AssetEditorLayout: React.FC<AssetEditorLayoutProps> = ({
  mediaUrl,
  mediaAlt,
  emptyText,
  children,
}) => (
  <div className="node-fullscreen-form-layout">
    <div className="node-fullscreen-form-side">
      {mediaUrl ? (
        <img src={mediaUrl} alt={mediaAlt} className="node-fullscreen-media asset-preview" />
      ) : (
        <div className="node-fullscreen-empty">{emptyText}</div>
      )}
    </div>
    <div className="node-fullscreen-form-main">{children}</div>
  </div>
);

export const RichTextFullscreen: React.FC<RichTextFullscreenProps> = ({
  contentRef,
  content,
  onContentChange,
  onContentCommit,
}) => (
  <div className="node-fullscreen-rich-text-wrap">
    <div
      ref={contentRef}
      className="node-fullscreen-rich-text"
      contentEditable
      onInput={() => onContentChange(contentRef.current?.innerHTML || '')}
      onBlur={() => onContentCommit(contentRef.current?.innerHTML || content)}
      onKeyDown={(e) => e.stopPropagation()}
      suppressContentEditableWarning
    />
  </div>
);

export const ShapeFullscreen: React.FC<ShapeFullscreenProps> = ({ value, onChange, onBlur }) => (
  <div className="node-fullscreen-shape-layout">
    <div className="node-fullscreen-shape-preview">
      <div className="node-fullscreen-shape-circle" />
    </div>
    <label className="node-fullscreen-form-field">
      <span>Shape Label</span>
      <textarea
        className="node-fullscreen-form-input node-fullscreen-form-textarea"
        value={value}
        placeholder="输入形状说明文本..."
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
    </label>
  </div>
);
