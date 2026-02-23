import React, { useState, useEffect, useCallback } from 'react';
import { LibraryScene } from '@/types/scene';
import { buildNewScene } from '@/lib/libraries/sceneLibrary';
import { readFileAsDataURL } from '@/lib/utils/fileReaders';
import '@/components/cards/CharacterCard.css'; // Reusing styles for now

interface SceneCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (scene: LibraryScene) => void;
    initialScene?: LibraryScene | null;
}

const parseTagList = (tags: string): string[] =>
    tags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

const buildFallbackImage = (name: string): string =>
    `https://via.placeholder.com/400x300?text=${encodeURIComponent(name)}`;

export const SceneCreateModal: React.FC<SceneCreateModalProps> = ({
    isOpen,
    onClose,
    onSave,
    initialScene
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [visualPrompt, setVisualPrompt] = useState('');
    const [imageUrl, setImageUrl] = useState('');
    const [tags, setTags] = useState('');

    const resetForm = useCallback(() => {
        setName('');
        setDescription('');
        setVisualPrompt('');
        setImageUrl('');
        setTags('');
    }, []);

    const populateForm = useCallback((scene: LibraryScene) => {
        setName(scene.name);
        setDescription(scene.description);
        setVisualPrompt(scene.visualPrompt);
        setImageUrl(scene.imageUrl);
        setTags(scene.tags.join(', '));
    }, []);

    useEffect(() => {
        if (!isOpen) return;
        if (initialScene) {
            populateForm(initialScene);
            return;
        }
        resetForm();
    }, [isOpen, initialScene, populateForm, resetForm]);

    const canSave = name.trim().length > 0;
    const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        try {
            const dataUrl = await readFileAsDataURL(file);
            if (dataUrl) {
                setImageUrl(dataUrl);
            }
        } catch {
            // Keep current value when read fails.
        }
    }, []);

    const handleSave = () => {
        if (!canSave) return;

        const normalizedName = name.trim();
        const normalizedDescription = description.trim();
        const normalizedVisualPrompt = visualPrompt.trim();
        const normalizedImageUrl = imageUrl.trim() || buildFallbackImage(normalizedName);
        const tagList = parseTagList(tags);

        const sceneData: LibraryScene = initialScene ? {
            ...initialScene,
            name: normalizedName,
            description: normalizedDescription,
            visualPrompt: normalizedVisualPrompt,
            imageUrl: normalizedImageUrl,
            tags: tagList,
            updatedAt: new Date().toISOString()
        } : buildNewScene({
            name: normalizedName,
            description: normalizedDescription,
            visualPrompt: normalizedVisualPrompt,
            imageUrl: normalizedImageUrl,
            tags: tagList,
        });

        onSave(sceneData);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="char-create-overlay" onMouseDown={onClose}>
            <div className="char-create-modal" onMouseDown={(e) => e.stopPropagation()}>
                <div className="char-create-header">
                    <h2>{initialScene ? 'Edit Scene' : 'New Scene'}</h2>
                    <button className="char-create-close" onClick={onClose}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>

                <div className="char-create-body">
                    <div className="char-create-field">
                        <label>Name *</label>
                        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Abandoned Warehouse" />
                    </div>

                    <div className="char-create-field">
                        <label>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief scene description…"
                            rows={2}
                        />
                    </div>

                    <div className="char-create-field">
                        <label>Image</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <input
                                style={{ flex: 1 }}
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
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
                                    onChange={handleImageUpload}
                                />
                            </label>
                        </div>
                    </div>

                    <div className="char-create-field">
                        <label>Visual Prompt</label>
                        <textarea
                            value={visualPrompt}
                            onChange={(e) => setVisualPrompt(e.target.value)}
                            placeholder="Detailed visual description for generation…"
                            rows={3}
                        />
                    </div>

                    <div className="char-create-field">
                        <label>Tags (comma-separated)</label>
                        <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g. dark, interior, gritty" />
                    </div>
                </div>

                <div className="char-create-footer">
                    <button className="char-create-cancel-btn" onClick={onClose}>Cancel</button>
                    <button className="char-create-save-btn" onClick={handleSave} disabled={!canSave}>
                        {initialScene ? 'Save Changes' : 'Create Scene'}
                    </button>
                </div>
            </div>
        </div>
    );
};
