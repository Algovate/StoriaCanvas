import React, { useState } from 'react';
import { LibraryAsset } from '@/types/assets';

interface AssetCardProps {
    asset: LibraryAsset;
    categoryLabel: string;
    isMyAsset: boolean;
    onApply: (asset: LibraryAsset) => void;
    onDelete?: (assetId: string) => void;
}

interface AssetMediaPreviewProps {
    asset: LibraryAsset;
    onError: () => void;
}

const AssetMediaPreview: React.FC<AssetMediaPreviewProps> = ({ asset, onError }) => {
    if (asset.payload.mediaType === 'image') {
        return (
            <img
                src={asset.coverUrl}
                alt={asset.name}
                className="asset-card-cover"
                onError={onError}
            />
        );
    }

    if (asset.payload.mediaType === 'video') {
        return (
            <video
                src={asset.payload.url}
                className="asset-card-cover asset-card-cover-video"
                muted
                autoPlay
                loop
                playsInline
                preload="metadata"
                onError={onError}
            />
        );
    }

    return (
        <div className="asset-card-cover-audio">
            <div className="asset-card-cover-audio-icon">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M13 5V12.4C13 13.95 11.75 15.2 10.2 15.2C8.65 15.2 7.4 13.95 7.4 12.4C7.4 10.85 8.65 9.6 10.2 9.6C10.92 9.6 11.58 9.86 12.08 10.31V6.4L15.2 6.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
            </div>
            <audio src={asset.payload.url} className="asset-card-cover-audio-player" controls onError={onError} />
        </div>
    );
};

export const AssetCard: React.FC<AssetCardProps> = ({
    asset,
    categoryLabel,
    isMyAsset,
    onApply,
    onDelete,
}) => {
    const [coverBroken, setCoverBroken] = useState(false);
    const handleCoverError = () => setCoverBroken(true);

    return (
        <article className="asset-card">
            <div className="asset-card-cover-wrap">
                {!coverBroken && <AssetMediaPreview asset={asset} onError={handleCoverError} />}
                {coverBroken && (
                    <div className="asset-card-cover-fallback">
                        <span>Preview unavailable</span>
                    </div>
                )}
                <button
                    className="asset-card-apply-fab"
                    onClick={(e) => {
                        e.stopPropagation();
                        onApply(asset);
                    }}
                    title="Apply asset"
                >
                    Apply
                </button>
                {isMyAsset && (
                    <button
                        className="asset-card-delete-fab"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDelete && onDelete(asset.id);
                        }}
                        title="Delete asset"
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M4 5H12M6 5V4H10V5M11.2 5V12.2C11.2 12.64 10.84 13 10.4 13H5.6C5.16 13 4.8 12.64 4.8 12.2V5H11.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                )}
            </div>
            <h3>{asset.name}</h3>
            <p>{categoryLabel}</p>
        </article>
    );
};
