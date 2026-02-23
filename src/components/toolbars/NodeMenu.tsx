import React, { useEffect, useRef } from 'react';
import { NodeType } from '@/types';
import './NodeMenu.css';

export interface NodeMenuItem {
  type: NodeType;
  label: string;
  icon: React.ReactNode;
  description: string;
  color: string;
}

const nodeMenuItems: NodeMenuItem[] = [
  {
    type: 'image-gen',
    label: '图像生成',
    description: 'AI 生成图像',
    color: '#8b5cf6',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M12 4L10 9H14L12 4Z" fill="currentColor"/>
        <rect x="5" y="9" width="14" height="11" rx="1" stroke="currentColor" strokeWidth="1.5"/>
      </svg>
    ),
  },
  {
    type: 'video-gen',
    label: '视频生成',
    description: 'AI 生成视频',
    color: '#f43f5e',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M19 5L15 8.5V5H4V15H15V11.5L19 15V5Z" fill="currentColor"/>
      </svg>
    ),
  },
  {
    type: 'image-display',
    label: '图像展示',
    description: '展示图像内容',
    color: '#38bdf8',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="8" cy="10" r="1.5" fill="currentColor"/>
        <path d="M3 17L7 13L10 16L15 11L21 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    type: 'video-display',
    label: '视频展示',
    description: '展示视频内容',
    color: '#22c55e',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M19 5L15 8.5V5H4V15H15V11.5L19 15V5Z" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="9" cy="10" r="1.5" fill="currentColor"/>
      </svg>
    ),
  },
  {
    type: 'audio-display',
    label: '音频节点',
    description: '上传并播放音频',
    color: '#f59e0b',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M8 16.5C6.6 16.5 5.5 15.4 5.5 14C5.5 12.6 6.6 11.5 8 11.5C8.6 11.5 9.2 11.7 9.6 12V6.5L16.5 5V13.5C16.5 14.9 15.4 16 14 16C12.6 16 11.5 14.9 11.5 13.5C11.5 12.1 12.6 11 14 11C14.6 11 15.2 11.2 15.6 11.5V7.2L10.4 8.3V14C10.4 15.4 9.3 16.5 8 16.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
      </svg>
    ),
  },
  {
    type: 'text-gen',
    label: '文本生成',
    description: 'AI 生成文本',
    color: '#34d399',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M4 6H20M4 11H14M4 16H17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M18.5 13.5L20 16L22.5 17.5L20 19L18.5 21.5L17 19L14.5 17.5L17 16L18.5 13.5Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    type: 'text',
    label: '文本',
    description: '添加文本内容',
    color: '#94a3b8',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M5 5H19M12 5V19M8 19H16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    type: 'table',
    label: '表格',
    description: '添加可编辑表格',
    color: '#22d3ee',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="4" width="17" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3.5 9.3H20.5M3.5 14.7H20.5M9.2 4V20M14.8 4V20" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
  },
  {
    type: 'storyboard',
    label: '分镜',
    description: '镜头表与创意卡片视图',
    color: '#f59e0b',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="4" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3.5 9.2H20.5M9 9.2V20M14.8 9.2V20" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="6.4" cy="6.6" r="0.9" fill="currentColor" />
        <circle cx="9.2" cy="6.6" r="0.9" fill="currentColor" />
      </svg>
    ),
  },
  {
    type: 'image-editor',
    label: '图像编辑',
    description: '进入图像编辑器',
    color: '#60a5fa',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9.2 14.8L15.5 8.5L17.3 10.3L11 16.6L8.7 17L9.2 14.8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    type: 'video-editor',
    label: '视频编辑',
    description: '进入视频编辑器',
    color: '#22c55e',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="4.5" width="11" height="15" rx="2.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M14.8 8L20.5 5V19L14.8 16V8Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    ),
  },
];

interface NodeMenuProps {
  x: number;
  y: number;
  onSelect: (type: NodeType) => void;
  onClose: () => void;
  allowedTypes?: NodeType[];
  portHints?: Partial<Record<NodeType, string>>;
}

export const NodeMenu: React.FC<NodeMenuProps> = ({
  x,
  y,
  onSelect,
  onClose,
  allowedTypes,
  portHints,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const filteredItems = allowedTypes
    ? nodeMenuItems.filter(item => allowedTypes.includes(item.type))
    : nodeMenuItems;

  return (
    <div
      ref={menuRef}
      className="node-menu"
      style={{
        left: x,
        top: y,
      }}
    >
      <div className="node-menu-header">
        <span className="node-menu-title">选择节点类型</span>
        <button className="node-menu-close" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M3 3L13 13M3 13L13 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
      </div>

      <div className="node-menu-items">
        {filteredItems.length === 0 ? (
          <div className="node-menu-empty">当前端口没有可创建的兼容节点</div>
        ) : (
          filteredItems.map((item) => (
            <button
              key={item.type}
              className="node-menu-item"
              onClick={() => onSelect(item.type)}
              style={{ '--item-color': item.color } as React.CSSProperties}
            >
              <div className="node-menu-item-icon" style={{ background: item.color }}>
                {item.icon}
              </div>
              <div className="node-menu-item-info">
                <span className="node-menu-item-label">{item.label}</span>
                <span className="node-menu-item-description">
                  {portHints?.[item.type] ? `${item.description} · ${portHints[item.type]}` : item.description}
                </span>
              </div>
              <svg className="node-menu-item-arrow" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          ))
        )}
      </div>

      <div className="node-menu-footer">
        <span className="node-menu-hint">按 ESC 关闭</span>
      </div>
    </div>
  );
};
