import React, { useState, useCallback, useEffect } from 'react';
import { LibraryCharacter } from '@/types/character';
import {
    ROLE_OPTIONS,
    buildNewCharacter,
    generateVisualPromptFromTraits,
} from '@/lib/libraries/characterLibrary';
import { readFileAsDataURL } from '@/lib/utils/fileReaders';
import '@/components/cards/CharacterCard.css'; // shares styles

interface CharacterCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (char: LibraryCharacter) => void;
    initialCharacter?: LibraryCharacter | null;
}

const INITIAL_TRAITS: LibraryCharacter['traits'] = {};

const buildFallbackAvatar = (name: string): string =>
    'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#3b82f6"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="white" font-size="120" font-family="sans-serif">${name.charAt(0).toUpperCase()}</text></svg>`
    );

const parseTagList = (tags: string): string[] =>
    tags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

export const CharacterCreateModal: React.FC<CharacterCreateModalProps> = ({
    isOpen,
    onClose,
    onSave,
    initialCharacter,
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [visualPrompt, setVisualPrompt] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [traits, setTraits] = useState<LibraryCharacter['traits']>(INITIAL_TRAITS);
    const [tags, setTags] = useState('');

    const resetForm = useCallback(() => {
        setName('');
        setDescription('');
        setVisualPrompt('');
        setAvatarUrl('');
        setTraits(INITIAL_TRAITS);
        setTags('');
    }, []);

    const populateForm = useCallback((character: LibraryCharacter) => {
        setName(character.name);
        setDescription(character.description);
        setVisualPrompt(character.visualPrompt);
        setAvatarUrl(character.avatarUrl);
        setTraits(character.traits || INITIAL_TRAITS);
        setTags((character.tags || []).join(', '));
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        if (initialCharacter) {
            populateForm(initialCharacter);
            return;
        }
        resetForm();
    }, [isOpen, initialCharacter, populateForm, resetForm]);

    // Auto-generate visual prompt from traits
    const handleAutoPrompt = useCallback(() => {
        if (name.trim()) {
            setVisualPrompt(generateVisualPromptFromTraits(name.trim(), traits));
        }
    }, [name, traits]);

    const updateTrait = useCallback(
        (key: keyof LibraryCharacter['traits'], value: string) => {
            setTraits(prev => ({ ...prev, [key]: value || undefined }));
        },
        []
    );
    const handleAvatarUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const dataUrl = await readFileAsDataURL(file);
            if (dataUrl) {
                setAvatarUrl(dataUrl);
            }
        } catch {
            // Keep current value when read fails.
        }
    }, []);

    const canSave = name.trim().length > 0;

    const handleSave = () => {
        if (!canSave) return;
        const normalizedName = name.trim();
        const normalizedDescription = description.trim();
        const normalizedVisualPrompt = visualPrompt.trim();
        const normalizedAvatarUrl = avatarUrl || buildFallbackAvatar(normalizedName);
        const tagList = parseTagList(tags);

        const char = initialCharacter
            ? {
                ...initialCharacter,
                name: normalizedName,
                description: normalizedDescription,
                visualPrompt: normalizedVisualPrompt,
                avatarUrl: normalizedAvatarUrl,
                tags: tagList,
                traits,
                updatedAt: new Date().toISOString(),
            }
            : buildNewCharacter({
                name: normalizedName,
                description: normalizedDescription,
                visualPrompt: normalizedVisualPrompt,
                avatarUrl: normalizedAvatarUrl,
                tags: tagList,
                traits,
            });
        onSave(char);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="char-create-overlay" onMouseDown={onClose}>
            <div className="char-create-modal" onMouseDown={(e) => e.stopPropagation()}>
                <div className="char-create-header">
                    <h2>{initialCharacter ? 'Edit Character' : 'New Character'}</h2>
                    <button className="char-create-close" onClick={onClose}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>

                <div className="char-create-body">
                    <div className="char-create-field">
                        <label>Name *</label>
                        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 林小雨" />
                    </div>

                    <div className="char-create-field">
                        <label>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief character description…"
                            rows={2}
                        />
                    </div>

                    <div className="char-create-field">
                        <label>Avatar Image</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                style={{ flex: 1 }}
                                value={avatarUrl}
                                onChange={(e) => setAvatarUrl(e.target.value)}
                                placeholder="https://… or upload image"
                            />
                            <label className="char-create-upload-btn" style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                padding: '0 12px', background: 'rgba(148,163,184,0.1)',
                                border: '1px solid rgba(148,163,184,0.2)', borderRadius: 8,
                                cursor: 'pointer', color: '#cbd5e1', fontSize: 13
                            }}>
                                Upload
                                <input
                                    type="file"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={handleAvatarUpload}
                                />
                            </label>
                        </div>
                    </div>

                    <div className="char-create-traits-row">
                        <div className="char-create-field">
                            <label>Role</label>
                            <select
                                value={traits.role ?? ''}
                                onChange={(e) => updateTrait('role', e.target.value)}
                                style={{
                                    width: '100%', borderRadius: 10,
                                    border: '1px solid rgba(148,163,184,0.22)',
                                    background: 'rgba(15,23,42,0.68)',
                                    color: '#e2e8f0', padding: '10px 12px',
                                    fontSize: 13, outline: 'none',
                                }}
                            >
                                <option value="">—</option>
                                {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <div className="char-create-field">
                            <label>Age</label>
                            <input value={traits.age ?? ''} onChange={(e) => updateTrait('age', e.target.value)} placeholder="e.g. 25" />
                        </div>
                    </div>

                    <div className="char-create-traits-row">
                        <div className="char-create-field">
                            <label>Gender</label>
                            <input value={traits.gender ?? ''} onChange={(e) => updateTrait('gender', e.target.value)} placeholder="e.g. Female" />
                        </div>
                        <div className="char-create-field">
                            <label>Build</label>
                            <input value={traits.build ?? ''} onChange={(e) => updateTrait('build', e.target.value)} placeholder="e.g. Slim" />
                        </div>
                    </div>

                    <div className="char-create-traits-row">
                        <div className="char-create-field">
                            <label>Hair Color</label>
                            <input value={traits.hairColor ?? ''} onChange={(e) => updateTrait('hairColor', e.target.value)} placeholder="e.g. Black" />
                        </div>
                        <div className="char-create-field">
                            <label>Hair Style</label>
                            <input value={traits.hairStyle ?? ''} onChange={(e) => updateTrait('hairStyle', e.target.value)} placeholder="e.g. Long straight" />
                        </div>
                    </div>

                    <div className="char-create-field">
                        <label>
                            Visual Prompt
                            <button
                                onClick={handleAutoPrompt}
                                style={{
                                    marginLeft: 8, border: 'none', background: 'rgba(167,139,250,0.18)',
                                    color: '#c4b5fd', borderRadius: 6, padding: '2px 8px', fontSize: 11,
                                    cursor: 'pointer',
                                }}
                            >
                                Auto Generate
                            </button>
                        </label>
                        <textarea
                            value={visualPrompt}
                            onChange={(e) => setVisualPrompt(e.target.value)}
                            placeholder="A detailed prompt describing the character's visual appearance…"
                            rows={3}
                        />
                    </div>

                    <div className="char-create-field">
                        <label>Tags (comma-separated)</label>
                        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. hero, warrior, modern" />
                    </div>
                </div>

                <div className="char-create-footer">
                    <button className="char-create-cancel-btn" onClick={onClose}>Cancel</button>
                    <button className="char-create-save-btn" onClick={handleSave} disabled={!canSave}>
                        {initialCharacter ? 'Save Changes' : 'Create Character'}
                    </button>
                </div>
            </div>
        </div>
    );
};
