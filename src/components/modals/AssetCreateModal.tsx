import React, { useEffect, useMemo, useState } from 'react';
import { ASSET_CATEGORY_OPTIONS } from '@/lib/libraries/assetsLibrary';
import { AssetCategory, AssetMediaType, LibraryAsset } from '@/types/assets';
import './AssetCreateModal.css';

interface AssetCreateModalProps {
  isOpen: boolean;
  defaultName: string;
  defaultCoverUrl: string;
  defaultCategory: AssetCategory;
  existingAssets: LibraryAsset[];
  onClose: () => void;
  onCreate: (params: { name: string; category: AssetCategory; coverUrl: string }) => void;
  onAddToExisting: (params: { assetId: string; category: AssetCategory; coverUrl: string }) => void;
}

type SaveMode = 'create' | 'existing';
type CoverPreviewType = AssetMediaType;

const inferCoverPreviewType = (url: string, fallback: AssetCategory): CoverPreviewType => {
  const lower = url.trim().toLowerCase();
  if (!lower) return fallback;

  if (lower.startsWith('data:image/')) return 'image';
  if (lower.startsWith('data:video/')) return 'video';
  if (lower.startsWith('data:audio/')) return 'audio';

  if (/\.(png|jpe?g|gif|webp|bmp|svg|avif)(\?|#|$)/.test(lower)) return 'image';
  if (/\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/.test(lower)) return 'video';
  if (/\.(mp3|wav|ogg|m4a|aac|flac)(\?|#|$)/.test(lower)) return 'audio';

  return fallback;
};

interface CoverPreviewProps {
  coverUrl: string;
  coverPreviewType: CoverPreviewType;
  coverBroken: boolean;
  onError: () => void;
}

const CoverPreview: React.FC<CoverPreviewProps> = ({
  coverUrl,
  coverPreviewType,
  coverBroken,
  onError,
}) => {
  if (!coverUrl || coverBroken) {
    return (
      <div className="asset-create-cover-empty">
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <rect x="2.5" y="3.5" width="17" height="15" rx="2.6" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8.2" cy="9" r="1.8" fill="currentColor" />
          <path d="M4.8 16L9 11.8L11.6 14L15.8 9.8L17.6 11.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{coverUrl ? 'Cover preview unavailable' : 'No cover'}</span>
      </div>
    );
  }

  if (coverPreviewType === 'image') {
    return <img src={coverUrl} alt="cover" className="asset-create-cover" onError={onError} />;
  }

  if (coverPreviewType === 'video') {
    return (
      <video
        src={coverUrl}
        className="asset-create-cover asset-create-cover-video"
        muted
        autoPlay
        loop
        playsInline
        onError={onError}
      />
    );
  }

  return (
    <div className="asset-create-cover-audio">
      <div className="asset-create-cover-audio-icon">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <path d="M18 7V17.2C18 19.3 16.3 21 14.2 21C12.1 21 10.4 19.3 10.4 17.2C10.4 15.1 12.1 13.4 14.2 13.4C15.16 13.4 16.04 13.76 16.7 14.35V9.2L21 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <audio src={coverUrl} className="asset-create-cover-audio-player" controls onError={onError} />
    </div>
  );
};

export const AssetCreateModal: React.FC<AssetCreateModalProps> = ({
  isOpen,
  defaultName,
  defaultCoverUrl,
  defaultCategory,
  existingAssets,
  onClose,
  onCreate,
  onAddToExisting,
}) => {
  const [mode, setMode] = useState<SaveMode>('create');
  const [name, setName] = useState(defaultName);
  const [category, setCategory] = useState<AssetCategory>(defaultCategory);
  const [coverUrl, setCoverUrl] = useState(defaultCoverUrl);
  const [targetAssetId, setTargetAssetId] = useState('');
  const [coverBroken, setCoverBroken] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setMode('create');
    setName(defaultName || 'My Asset');
    setCoverUrl(defaultCoverUrl);
    setCategory(defaultCategory);
    setTargetAssetId(existingAssets[0]?.id || '');
    setCoverBroken(false);
  }, [isOpen, defaultName, defaultCoverUrl, defaultCategory, existingAssets]);

  useEffect(() => {
    if (!isOpen) return;
    setCoverBroken(false);
  }, [coverUrl, isOpen]);

  const canCreate = useMemo(() => name.trim().length > 0 && coverUrl.trim().length > 0, [name, coverUrl]);
  const canAddToExisting = useMemo(() => targetAssetId.length > 0 && coverUrl.trim().length > 0, [targetAssetId, coverUrl]);
  const coverPreviewType = useMemo(
    () => inferCoverPreviewType(coverUrl, category),
    [coverUrl, category]
  );

  if (!isOpen) return null;

  return (
    <div className="asset-create-overlay" onMouseDown={onClose}>
      <section className="asset-create-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="asset-create-top-glow" />
        <div className="asset-create-tabs">
          <button className={`asset-create-tab ${mode === 'create' ? 'active' : ''}`} onClick={() => setMode('create')}>
            Create Asset
          </button>
          <button className={`asset-create-tab ${mode === 'existing' ? 'active' : ''}`} onClick={() => setMode('existing')}>
            Add to Existing
          </button>
        </div>

        <div className="asset-create-body">
          <div className="asset-create-cover-col">
            <label className="asset-create-label">Cover <span className="asset-create-required">*</span></label>
            <div className="asset-create-cover-wrap">
              <CoverPreview
                coverUrl={coverUrl}
                coverPreviewType={coverPreviewType}
                coverBroken={coverBroken}
                onError={() => setCoverBroken(true)}
              />
            </div>
          </div>

          <div className="asset-create-fields">
            {mode === 'create' ? (
              <>
                <label className="asset-create-label">Name <span className="asset-create-required">*</span></label>
                <input className="asset-create-input" value={name} onChange={(e) => setName(e.target.value)} />
              </>
            ) : (
              <>
                <label className="asset-create-label">Target Asset <span className="asset-create-required">*</span></label>
                <select className="asset-create-input asset-create-select" value={targetAssetId} onChange={(e) => setTargetAssetId(e.target.value)}>
                  {existingAssets.map(asset => (
                    <option key={asset.id} value={asset.id}>{asset.name}</option>
                  ))}
                </select>
              </>
            )}

            <label className="asset-create-label">Category <span className="asset-create-required">*</span></label>
            <select
              className="asset-create-input asset-create-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as AssetCategory)}
            >
              {ASSET_CATEGORY_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        </div>

        <footer className="asset-create-footer">
          {mode === 'create' ? (
            <button className="asset-create-submit" disabled={!canCreate} onClick={() => onCreate({ name, category, coverUrl })}>Create</button>
          ) : (
            <button
              className="asset-create-submit"
              disabled={!canAddToExisting}
              onClick={() => onAddToExisting({ assetId: targetAssetId, category, coverUrl })}
            >
              Save
            </button>
          )}
        </footer>
      </section>
    </div>
  );
};
