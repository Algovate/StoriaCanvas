import React from 'react';

export const ClapperboardIcon: React.FC = () => (
    <svg className="storyboard-node-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="6" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <path d="M2 10H18" stroke="currentColor" strokeWidth="1.4" />
        <path d="M6 6L8 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M11 6L13 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M4 3L6 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M9 3L11 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M14 3L16 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M3 3H17" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
);

export const ChevronIcon: React.FC = () => (
    <svg className="storyboard-strip-chevron" width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path d="M5.5 7L9 10.5L12.5 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const FrameEmptyIcon: React.FC = () => (
    <svg className="storyboard-frame-empty-icon" width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2.5" y="4" width="15" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="7" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1" />
        <path d="M2.5 13L6.5 9.5L9.5 12.5L12.5 10L17.5 14" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export const FieldsIcon: React.FC = () => (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M2 4H12M2 7H12M2 10H8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
);

export const PlusSmallIcon: React.FC = () => (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 2.5V9.5M2.5 6H9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
);

export const VideoGenIcon: React.FC = () => (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="1" y="3" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M5.5 6L9 8L5.5 10V6Z" fill="currentColor" />
    </svg>
);
