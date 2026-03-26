import React from 'react';
import ReactDOM from 'react-dom';
import './ReferenceMentionMenu.css';

interface ReferenceMentionMenuProps {
  items: Array<{ id: string; url?: string; type: 'image' | 'video' | 'audio'; index: number }>;
  selectedIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
  position: { top: number; left: number };
}

export const ReferenceMentionMenu: React.FC<ReferenceMentionMenuProps> = ({
  items,
  selectedIndex,
  onSelect,
  onClose,
  position,
}) => {
  if (items.length === 0) return null;

  return ReactDOM.createPortal(
    <>
      <div className="reference-mention-overlay" onClick={onClose} />
      <div 
        className="reference-mention-menu"
        style={{ top: position.top, left: position.left }}
        onMouseDown={(e) => e.preventDefault()} // Prevent textarea blur
      >
        <div className="reference-mention-header">选择参考素材</div>
        <div className="reference-mention-list">
          {items.map((item, i) => (
            <div
              key={item.id}
              className={`reference-mention-item ${i === selectedIndex ? 'selected' : ''}`}
              onClick={() => onSelect(item.index)}
              onMouseEnter={() => {}} // Could sync selectedIndex if needed
            >
              <div className="reference-mention-thumb">
                {item.type === 'video' ? (
                  <video src={item.url} muted />
                ) : item.type === 'audio' ? (
                  <div className="reference-mention-audio-icon">♪</div>
                ) : (
                  <img src={item.url} alt="" />
                )}
              </div>
              <div className="reference-mention-info">
                <span className="reference-mention-tag">@图{item.index}</span>
                <span className="reference-mention-type">
                  {item.type === 'video' ? '视频' : item.type === 'audio' ? '音频' : '图像'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
    , document.body
  );
};
