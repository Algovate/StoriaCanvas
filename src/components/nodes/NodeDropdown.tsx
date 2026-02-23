import React, { useEffect, useRef, ReactNode } from 'react';

/**
 * A single option item for NodeDropdown.
 */
export interface DropdownOption<T extends string | number> {
    value: T;
    label: string;
    /** Optional secondary description shown to the right of the label */
    desc?: string;
}

interface NodeDropdownProps<T extends string | number> {
    /** The chip trigger button class (e.g. "video-gen-chip" or "image-gen-chip") */
    chipClassName: string;
    /** Menu item class (e.g. "video-gen-model-item") */
    itemClassName: string;
    /** Optional icon rendered before the label */
    icon?: ReactNode;
    /** Currently selected value – used for label display and active highlight */
    value: T;
    /** Options to display in the dropdown */
    options: DropdownOption<T>[];
    /** Called when an option is selected */
    onChange: (v: T) => void;
    /** Button tooltip */
    title?: string;
    /** Whether the dropdown is currently open */
    isOpen: boolean;
    /** Toggle open/closed */
    onToggle: () => void;
    /** Close the dropdown */
    onClose: () => void;
    /** Extra CSS class applied to the root wrapper div */
    wrapperClassName?: string;
    /** Custom label override (defaults to option.label of selected value) */
    label?: string;
}

export function NodeDropdown<T extends string | number>({
    chipClassName,
    itemClassName,
    icon,
    value,
    options,
    onChange,
    title,
    isOpen,
    onToggle,
    onClose,
    wrapperClassName = '',
    label,
}: NodeDropdownProps<T>) {
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClick = (e: MouseEvent) => {
            if (!wrapperRef.current?.contains(e.target as Node)) onClose();
        };
        const handleKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        document.addEventListener('mousedown', handleClick);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleClick);
            document.removeEventListener('keydown', handleKey);
        };
    }, [isOpen, onClose]);

    const activeOption = options.find(o => o.value === value);
    const displayLabel = label ?? activeOption?.label ?? String(value);

    return (
        <div
            ref={wrapperRef}
            style={{ position: 'relative', display: 'inline-flex' }}
            className={wrapperClassName}
        >
            <button
                className={`${chipClassName} ${isOpen ? 'active' : ''}`}
                title={title}
                onClick={(e) => { e.stopPropagation(); onToggle(); }}
            >
                {icon}
                <span>{displayLabel}</span>
            </button>

            {isOpen && (
                <div
                    className="node-dropdown-menu"
                    onClick={(e) => e.stopPropagation()}
                >
                    {options.map(opt => (
                        <button
                            key={opt.value}
                            className={`${itemClassName} ${value === opt.value ? 'active' : ''}`}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => { onChange(opt.value); onClose(); }}
                        >
                            <span>{opt.label}</span>
                            {opt.desc && <span className="node-dropdown-desc">{opt.desc}</span>}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
