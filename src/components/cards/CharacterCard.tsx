import React, { useState } from 'react';
import { LibraryCharacter } from '@/types/character';

interface CharacterCardProps {
    character: LibraryCharacter;
    isMyCharacter: boolean;
    onUse: (character: LibraryCharacter) => void;
    onEdit?: (character: LibraryCharacter) => void;
    onDelete?: (id: string) => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({
    character,
    isMyCharacter,
    onUse,
    onEdit,
    onDelete,
}) => {
    const [imgBroken, setImgBroken] = useState(false);
    const roleLabel = character.traits.role ?? '';
    const agePart = character.traits.age ? ` · ${character.traits.age}岁` : '';

    return (
        <article className="char-card">
            <div className="char-card-avatar-wrap">
                {!imgBroken ? (
                    <img
                        src={character.avatarUrl}
                        alt={character.name}
                        className="char-card-avatar"
                        onError={() => setImgBroken(true)}
                    />
                ) : (
                    <div className="char-card-avatar-fallback">
                        <span>{character.name.charAt(0)}</span>
                    </div>
                )}

                {/* Color accent stripe */}
                {character.color && (
                    <div className="char-card-accent" style={{ background: character.color }} />
                )}

                {/* Hover overlay */}
                <div className="char-card-overlay">
                    <button className="char-card-action-btn" onClick={() => onUse(character)}>Use</button>
                    {isMyCharacter && onEdit && (
                        <button className="char-card-action-btn secondary" onClick={() => onEdit(character)}>Edit</button>
                    )}
                </div>

                {/* Delete FAB */}
                {isMyCharacter && onDelete && (
                    <button
                        className="char-card-delete-fab"
                        onClick={(e) => { e.stopPropagation(); onDelete(character.id); }}
                        title="Delete character"
                    >
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                            <path d="M4 5H12M6 5V4H10V5M11.2 5V12.2C11.2 12.64 10.84 13 10.4 13H5.6C5.16 13 4.8 12.64 4.8 12.2V5H11.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                )}
            </div>

            <div className="char-card-info">
                <h3>{character.name}</h3>
                <p className="char-card-meta">{roleLabel}{agePart}</p>
                {character.visualPrompt && (
                    <p className="char-card-prompt">{character.visualPrompt}</p>
                )}
            </div>
        </article>
    );
};
