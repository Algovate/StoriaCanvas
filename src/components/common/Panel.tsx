import React, { useEffect, useState, ReactNode } from 'react';
import './Panel.css';

export interface PanelProps {
    isOpen: boolean;
    onClose: () => void;
    children: ReactNode;
    headerContent?: ReactNode;
    className?: string; // Additional classes for the panel container
}

export const Panel: React.FC<PanelProps> = ({
    isOpen,
    onClose,
    children,
    headerContent,
    className = '',
}) => {
    const [fullscreen, setFullscreen] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="storia-panel-overlay" onMouseDown={onClose}>
            <section
                className={`storia-panel ${fullscreen ? 'fullscreen' : ''} ${className}`}
                onMouseDown={(e) => e.stopPropagation()}
            >
                {headerContent && (
                    <div className="storia-panel-header">
                        <div className="storia-panel-header-content">
                            {headerContent}
                        </div>
                        <button
                            className="storia-panel-fullscreen-toggle"
                            onClick={() => setFullscreen((f) => !f)}
                            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                        >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                {fullscreen ? (
                                    <>
                                        <path d="M5 2v3H2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M11 14v-3h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M14 5h-3V2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M2 11h3v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                    </>
                                ) : (
                                    <>
                                        <path d="M2 5V2h3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M14 11v3h-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M11 2h3v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                        <path d="M5 14H2v-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                                    </>
                                )}
                            </svg>
                        </button>
                    </div>
                )}
                {children}
            </section>
        </div>
    );
};
