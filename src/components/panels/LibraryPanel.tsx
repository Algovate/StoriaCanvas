import React, { useMemo, useState, useEffect } from 'react';
import { LibraryAsset } from '@/types/assets';
import { LibraryCharacter } from '@/types/character';
import { LibraryScene } from '@/types/scene';
import { CATEGORY_FILTERS, CategoryFilter, matchesAsset, CATEGORY_LABEL_MAP } from '@/lib/libraries/assetsLibrary';
import { ROLE_FILTER_OPTIONS, RoleFilter, matchesCharacter } from '@/lib/libraries/characterLibrary';
import { SCENE_FILTER_OPTIONS, SceneFilter, matchesScene } from '@/lib/libraries/sceneLibrary';
import { AssetCard } from '@/components/cards/AssetCard';
import { CharacterCard } from '@/components/cards/CharacterCard';
import { SceneCard } from '@/components/cards/SceneCard';
import { Panel } from '@/components/common/Panel';
import './LibraryPanel.css';
import '@/components/cards/AssetCard.css';
import '@/components/cards/CharacterCard.css';

export type LibraryMode = 'media' | 'characters' | 'scenes';
export type LibraryScopeTab = 'public' | 'my';

interface LibraryPanelProps {
    isOpen: boolean;
    onClose: () => void;
    initialMode?: LibraryMode;
    publicAssets: LibraryAsset[];
    myAssets: LibraryAsset[];
    onUseAsset: (asset: LibraryAsset) => void;
    onDeleteMyAsset: (assetId: string) => void;
    publicCharacters: LibraryCharacter[];
    myCharacters: LibraryCharacter[];
    onUseCharacter: (character: LibraryCharacter) => void;
    onEditCharacter?: (character: LibraryCharacter) => void;
    onDeleteMyCharacter: (id: string) => void;
    onCreateCharacter?: () => void;
    publicScenes?: LibraryScene[];
    myScenes?: LibraryScene[];
    onUseScene?: (scene: LibraryScene) => void;
    onEditScene?: (scene: LibraryScene) => void;
    onDeleteMyScene?: (id: string) => void;
    onCreateScene?: () => void;
    onUploadAsset?: () => void;
}

const MODE_TABS: Array<{ key: LibraryMode; label: string }> = [
    { key: 'media', label: 'Media' },
    { key: 'characters', label: 'Characters' },
    { key: 'scenes', label: 'Scenes' },
];

const SCOPE_TABS: Array<{ key: LibraryScopeTab; label: string }> = [
    { key: 'public', label: 'Public' },
    { key: 'my', label: 'My' },
];

const SEARCH_PLACEHOLDER: Record<LibraryMode, string> = {
    media: 'Search assets…',
    characters: 'Search characters…',
    scenes: 'Search scenes…',
};

interface HeaderControlsProps {
    mode: LibraryMode;
    scope: LibraryScopeTab;
    onUploadAsset?: () => void;
    onCreateCharacter?: () => void;
    onCreateScene?: () => void;
}

const HeaderControls: React.FC<HeaderControlsProps> = ({
    mode,
    scope,
    onUploadAsset,
    onCreateCharacter,
    onCreateScene,
}) => {
    if (scope !== 'my') return null;

    if (mode === 'media' && onUploadAsset) {
        return (
            <button className="library-create-btn" onClick={onUploadAsset}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4 }}>
                    <path d="M7 12V2M3 6L7 2L11 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Upload
            </button>
        );
    }

    if (mode === 'characters' && onCreateCharacter) {
        return (
            <button className="library-create-btn" onClick={onCreateCharacter}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4 }}>
                    <path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                New
            </button>
        );
    }

    if (mode === 'scenes' && onCreateScene) {
        return (
            <button className="library-create-btn" onClick={onCreateScene}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ marginRight: 4 }}>
                    <path d="M7 2V12M2 7H12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                New
            </button>
        );
    }

    return null;
};

interface EmptyStateProps {
    mode: LibraryMode;
    scope: LibraryScopeTab;
    query: string;
}

const EmptyState: React.FC<EmptyStateProps> = ({ mode, scope, query }) => {
    if (query) {
        if (mode === 'media') return <div className="library-empty">No matching assets found.</div>;
        if (mode === 'characters') return <div className="library-empty">No matching characters found.</div>;
        return <div className="library-empty">No matching scenes found.</div>;
    }

    if (mode === 'media') {
        return <div className="library-empty">{scope === 'my' ? "You haven't created any assets yet." : 'No public assets available.'}</div>;
    }
    if (mode === 'characters') {
        return <div className="library-empty">{scope === 'my' ? "You haven't created any characters yet." : 'No public characters available.'}</div>;
    }
    return <div className="library-empty">{scope === 'my' ? "You haven't created any scenes yet." : 'No public scenes available.'}</div>;
};

export const LibraryPanel: React.FC<LibraryPanelProps> = ({
    isOpen,
    onClose,
    initialMode = 'media',
    publicAssets,
    myAssets,
    onUseAsset,
    onDeleteMyAsset,
    publicCharacters,
    myCharacters,
    onUseCharacter,
    onEditCharacter,
    onDeleteMyCharacter,
    onCreateCharacter,
    publicScenes = [],
    myScenes = [],
    onUseScene,
    onEditScene,
    onDeleteMyScene,
    onCreateScene,
    onUploadAsset,
}) => {
    const [mode, setMode] = useState<LibraryMode>(initialMode);
    const [scope, setScope] = useState<LibraryScopeTab>('public');
    const [query, setQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
    const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
    const [sceneFilter, setSceneFilter] = useState<SceneFilter>('all');

    useEffect(() => {
        if (!isOpen) return;
        setMode(initialMode);
        setQuery('');
    }, [isOpen, initialMode]);

    const normalizedQuery = query.trim().toLowerCase();

    const filteredAssets = useMemo(() => {
        const source = scope === 'public' ? publicAssets : myAssets;
        return source.filter(asset => matchesAsset(asset, categoryFilter, normalizedQuery));
    }, [scope, publicAssets, myAssets, categoryFilter, normalizedQuery]);

    const filteredCharacters = useMemo(() => {
        const source = scope === 'public' ? publicCharacters : myCharacters;
        return source.filter(character => matchesCharacter(character, roleFilter, normalizedQuery));
    }, [scope, publicCharacters, myCharacters, roleFilter, normalizedQuery]);

    const filteredScenes = useMemo(() => {
        const source = scope === 'public' ? publicScenes : myScenes;
        return source.filter(scene => matchesScene(scene, sceneFilter, normalizedQuery));
    }, [scope, publicScenes, myScenes, sceneFilter, normalizedQuery]);

    return (
        <Panel
            isOpen={isOpen}
            onClose={onClose}
            className="library-panel"
            headerContent={
                <div className="library-header-row">
                    <div className="library-mode-tabs">
                        {MODE_TABS.map(tab => (
                            <button
                                key={tab.key}
                                className={`library-mode-tab ${mode === tab.key ? 'active' : ''}`}
                                onClick={() => {
                                    setMode(tab.key);
                                    setQuery('');
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="library-scope-tabs">
                        {SCOPE_TABS.map(tab => (
                            <button
                                key={tab.key}
                                className={`library-scope-tab ${scope === tab.key ? 'active' : ''}`}
                                onClick={() => setScope(tab.key)}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <HeaderControls
                        mode={mode}
                        scope={scope}
                        onUploadAsset={onUploadAsset}
                        onCreateCharacter={onCreateCharacter}
                        onCreateScene={onCreateScene}
                    />
                </div>
            }
        >
            <div className="library-controls">
                <input
                    className="library-search"
                    placeholder={SEARCH_PLACEHOLDER[mode]}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                <div className="library-filters">
                    {mode === 'media' && CATEGORY_FILTERS.map(filter => (
                        <button
                            key={filter.key}
                            className={`library-filter ${categoryFilter === filter.key ? 'active' : ''}`}
                            onClick={() => setCategoryFilter(filter.key)}
                        >
                            {filter.label}
                        </button>
                    ))}
                    {mode === 'characters' && ROLE_FILTER_OPTIONS.map(filter => (
                        <button
                            key={filter.key}
                            className={`library-filter ${roleFilter === filter.key ? 'active' : ''}`}
                            onClick={() => setRoleFilter(filter.key)}
                        >
                            {filter.label}
                        </button>
                    ))}
                    {mode === 'scenes' && SCENE_FILTER_OPTIONS.map(filter => (
                        <button
                            key={filter.key}
                            className={`library-filter ${sceneFilter === filter.key ? 'active' : ''}`}
                            onClick={() => setSceneFilter(filter.key)}
                        >
                            {filter.label}
                        </button>
                    ))}
                </div>
            </div>

            {mode === 'media' && (
                <div className="library-grid library-grid-media">
                    {filteredAssets.length === 0 ? (
                        <EmptyState mode={mode} scope={scope} query={query} />
                    ) : (
                        filteredAssets.map(asset => (
                            <AssetCard
                                key={asset.id}
                                asset={asset}
                                categoryLabel={CATEGORY_LABEL_MAP.get(asset.category) || 'Other'}
                                isMyAsset={scope === 'my'}
                                onApply={() => onUseAsset(asset)}
                                onDelete={scope === 'my' ? () => onDeleteMyAsset(asset.id) : undefined}
                            />
                        ))
                    )}
                </div>
            )}

            {mode === 'characters' && (
                <div className="library-grid library-grid-characters">
                    {filteredCharacters.length === 0 ? (
                        <EmptyState mode={mode} scope={scope} query={query} />
                    ) : (
                        filteredCharacters.map(character => (
                            <CharacterCard
                                key={character.id}
                                character={character}
                                isMyCharacter={scope === 'my'}
                                onUse={onUseCharacter}
                                onEdit={onEditCharacter}
                                onDelete={scope === 'my' ? onDeleteMyCharacter : undefined}
                            />
                        ))
                    )}
                </div>
            )}

            {mode === 'scenes' && (
                <div className="library-grid library-grid-scenes">
                    {filteredScenes.length === 0 ? (
                        <EmptyState mode={mode} scope={scope} query={query} />
                    ) : (
                        filteredScenes.map(scene => (
                            <SceneCard
                                key={scene.id}
                                scene={scene}
                                isMyScene={scope === 'my'}
                                onUse={(s) => onUseScene?.(s)}
                                onEdit={onEditScene ? (s) => onEditScene(s) : undefined}
                                onDelete={scope === 'my' && onDeleteMyScene ? onDeleteMyScene : undefined}
                            />
                        ))
                    )}
                </div>
            )}
        </Panel>
    );
};
