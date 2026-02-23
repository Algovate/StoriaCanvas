import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './ImageDisplayNode.css';
import { computeBestAspectFitNodeSize, type AspectFitAxis, type Size2D } from './mediaNodeLayout';
import { useExternalMediaGridLayout } from './useExternalMediaGridLayout';

type ImageFitMode = 'cover' | 'contain';
type ImageAnglePreset = 0 | 1 | 2;
type OutpaintRatio = 'original' | '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

type ImageDisplayUpdates = {
  url?: string;
  thumbnail?: string;
  imageUrls?: string[];
  imageActiveIndex?: number;
  imageCollapsed?: boolean;
  imageFit?: ImageFitMode;
  imageScale?: number;
  imageRotation?: number;
  imageFlipX?: boolean;
  imageEnhanced?: boolean;
  imageRedraw?: boolean;
  imageEraseMode?: boolean;
  imageOutpainting?: boolean;
  imageCutout?: boolean;
  imageRelight?: boolean;
  imageAnglePreset?: ImageAnglePreset;
  imageOutpaintRatio?: OutpaintRatio;
  imageOutpaintOffsetX?: number;
  imageOutpaintOffsetY?: number;
  imageAspectLockAxis?: AspectFitAxis;
  width?: number;
  height?: number;
};

type ImageVisualState = Required<{
  imageFit: ImageFitMode;
  imageScale: number;
  imageRotation: number;
  imageFlipX: boolean;
  imageEnhanced: boolean;
  imageRedraw: boolean;
  imageEraseMode: boolean;
  imageOutpainting: boolean;
  imageCutout: boolean;
  imageRelight: boolean;
  imageAnglePreset: ImageAnglePreset;
  imageOutpaintRatio: OutpaintRatio;
  imageOutpaintOffsetX: number;
  imageOutpaintOffsetY: number;
}>;

const OUTPAINT_RATIOS: OutpaintRatio[] = ['original', '1:1', '3:4', '4:3', '9:16', '16:9'];
const OUTPAINT_RATIO_MAP: Record<Exclude<OutpaintRatio, 'original'>, number> = {
  '1:1': 1,
  '3:4': 3 / 4,
  '4:3': 4 / 3,
  '9:16': 9 / 16,
  '16:9': 16 / 9,
};

interface ImageDisplayNodeProps {
  id: string;
  url?: string;
  thumbnail?: string;
  imageUrls?: string[];
  activeImageIndex?: number;
  isCollapsed?: boolean;
  prompt?: string;
  sourceId?: string;
  isSelected?: boolean;
  showContextToolbar?: boolean;
  imageFit?: ImageFitMode;
  imageScale?: number;
  imageRotation?: number;
  imageFlipX?: boolean;
  imageEnhanced?: boolean;
  imageRedraw?: boolean;
  imageEraseMode?: boolean;
  imageOutpainting?: boolean;
  imageCutout?: boolean;
  imageRelight?: boolean;
  imageAnglePreset?: ImageAnglePreset;
  imageOutpaintRatio?: OutpaintRatio;
  imageOutpaintOffsetX?: number;
  imageOutpaintOffsetY?: number;
  imageAspectLockAxis?: AspectFitAxis;
  onUploadImage?: (file: File) => void;
  onEmitProcessedImage?: (imageUrl: string) => void;
  onImageUpdate?: (updates: ImageDisplayUpdates) => void;
  onClearImage?: () => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
}

interface ImageContextToolbarProps {
  imageEnhanced: boolean;
  imageOutpainting: boolean;
  imageRelight: boolean;
  onToggleEnhanced: () => void;
  onToggleOutpainting: () => void;
  onToggleRelight: () => void;
  onFitToImage: () => void;
  onReset: () => void;
  onClear: () => void;
}

const ImageContextToolbar: React.FC<ImageContextToolbarProps> = ({
  imageEnhanced,
  imageOutpainting,
  imageRelight,
  onToggleEnhanced,
  onToggleOutpainting,
  onToggleRelight,
  onFitToImage,
  onReset,
  onClear,
}) => (
  <div className="image-context-toolbar floating" onClick={(e) => e.stopPropagation()}>
    <div className="tool-group">
      <button className={`tool-btn ${imageEnhanced ? 'active' : ''}`} onClick={onToggleEnhanced} title="增强">Enhance</button>
      <button className={`tool-btn ${imageOutpainting ? 'active' : ''}`} onClick={onToggleOutpainting} title="扩图">Outpainting</button>
      <button className={`tool-btn ${imageRelight ? 'active' : ''}`} onClick={onToggleRelight} title="重布光">Relight</button>
    </div>

    <div className="tool-divider" />

    <div className="tool-group">
      <button className="tool-btn tool-icon-only" onClick={onFitToImage} title="匹配图片比例">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <rect x="2" y="2" width="10" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
          <path d="M4.5 7H9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </button>
      <button className="tool-btn tool-icon-only" onClick={onReset} title="重置">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M10.6 5V2.7H8.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M10.4 8.1C9.9 9.7 8.4 10.8 6.7 10.8C4.5 10.8 2.8 9.1 2.8 6.9C2.8 4.7 4.5 3 6.7 3C7.8 3 8.8 3.4 9.5 4.1L10.6 5.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
        </svg>
      </button>
      <button className="tool-btn tool-danger tool-icon-only" onClick={onClear} title="清除">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M3 4H11M5 4V3H9V4M10.5 4V11C10.5 11.55 10.05 12 9.5 12H4.5C3.95 12 3.5 11.55 3.5 11V4H10.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </div>
  </div>
);

export const ImageDisplayNode: React.FC<ImageDisplayNodeProps> = ({
  id: _id,
  url,
  thumbnail,
  imageUrls = [],
  activeImageIndex = 0,
  isCollapsed = true,
  prompt,
  sourceId,
  isSelected: _isSelected = false,
  showContextToolbar = false,
  imageFit = 'contain',
  imageScale = 1,
  imageRotation = 0,
  imageFlipX = false,
  imageEnhanced = false,
  imageRedraw = false,
  imageEraseMode = false,
  imageOutpainting = false,
  imageCutout = false,
  imageRelight = false,
  imageAnglePreset = 0,
  imageOutpaintRatio = 'original',
  imageOutpaintOffsetX = 0,
  imageOutpaintOffsetY = 0,
  imageAspectLockAxis = 'auto',
  onUploadImage,
  onEmitProcessedImage,
  onImageUpdate,
  onClearImage,
  isPlaying: _isPlaying = false,
  onTogglePlay: _onTogglePlay,
}) => {
  const [isOutpaintDragging, setIsOutpaintDragging] = useState(false);
  const [previewAspectRatio, setPreviewAspectRatio] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const outpaintStageRef = useRef<HTMLDivElement>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const outpaintDragRef = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);
  const lastAutoResizeSizeRef = useRef<Size2D | null>(null);

  const normalizedUrls = useMemo(() => {
    const list = imageUrls.filter((u): u is string => typeof u === 'string' && u.length > 0);
    if (list.length > 0) return list;
    const single = url || thumbnail;
    return single ? [single] : [];
  }, [imageUrls, url, thumbnail]);
  const imageCount = normalizedUrls.length;
  const safeActiveIndex = Math.max(0, Math.min(activeImageIndex, Math.max(0, imageCount - 1)));
  const displayUrl = normalizedUrls[safeActiveIndex] || '';
  const expandedGridImages = normalizedUrls.slice(0, 4);
  const showExternalGrid = imageCount > 1 && !isCollapsed && !imageOutpainting;
  const safeExternalActiveIndex = Math.max(0, Math.min(safeActiveIndex, expandedGridImages.length - 1));
  const {
    externalGridSide,
    externalGridWidth,
    isExternalGridCompact,
    externalGridClassName,
  } = useExternalMediaGridLayout({
    showExternalGrid,
    expandedGridCount: expandedGridImages.length,
    frameRef: previewFrameRef,
  });

  const preventNativeImageDrag = (e: React.DragEvent<HTMLImageElement>) => {
    e.preventDefault();
  };

  const selectImageAt = (index: number) => {
    if (index < 0 || index >= imageCount) return;
    const nextUrl = normalizedUrls[index];
    onImageUpdate?.({
      imageActiveIndex: index,
      url: nextUrl,
      thumbnail: nextUrl,
    });
  };

  const toggleCollapsed = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (imageCount <= 1) return;
    const next = !isCollapsed;
    onImageUpdate?.({ imageCollapsed: next });
  };

  useEffect(() => {
    if (!displayUrl || imageOutpainting) {
      setPreviewAspectRatio(null);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.onload = () => {
      if (cancelled) return;
      const naturalW = Math.max(1, image.naturalWidth || 1);
      const naturalH = Math.max(1, image.naturalHeight || 1);
      setPreviewAspectRatio(naturalW / naturalH);
    };
    image.onerror = () => {
      if (!cancelled) setPreviewAspectRatio(null);
    };
    image.src = displayUrl;
    return () => {
      cancelled = true;
    };
  }, [displayUrl, imageOutpainting]);

  useEffect(() => {
    if (!previewAspectRatio || imageOutpainting) return;
    const frame = previewFrameRef.current;
    const node = frame?.closest('.image-display-node') as HTMLElement | null;
    if (!frame || !node) return;

    const frameWidth = frame.clientWidth;
    const frameHeight = frame.clientHeight;
    if (!frameWidth || !frameHeight) return;

    const { width: nextWidth, height: nextHeight } = computeBestAspectFitNodeSize({
      nodeWidth: node.clientWidth,
      nodeHeight: node.clientHeight,
      frameWidth,
      frameHeight,
      aspectRatio: previewAspectRatio,
      preferredAxis: imageAspectLockAxis,
      minNodeWidth: 220,
      minNodeHeight: 200,
    });

    const last = lastAutoResizeSizeRef.current;
    if (last && last.width === nextWidth && last.height === nextHeight) return;
    if (Math.abs(node.clientWidth - nextWidth) <= 1 && Math.abs(node.clientHeight - nextHeight) <= 1) return;

    lastAutoResizeSizeRef.current = { width: nextWidth, height: nextHeight };
    onImageUpdate?.({ width: nextWidth, height: nextHeight });
  }, [previewAspectRatio, imageOutpainting, imageAspectLockAxis, onImageUpdate]);

  const composeVisualState = (overrides?: Partial<ImageVisualState>): ImageVisualState => ({
    imageFit: overrides?.imageFit ?? imageFit,
    imageScale: overrides?.imageScale ?? imageScale,
    imageRotation: overrides?.imageRotation ?? imageRotation,
    imageFlipX: overrides?.imageFlipX ?? imageFlipX,
    imageEnhanced: overrides?.imageEnhanced ?? imageEnhanced,
    imageRedraw: overrides?.imageRedraw ?? imageRedraw,
    imageEraseMode: overrides?.imageEraseMode ?? imageEraseMode,
    imageOutpainting: overrides?.imageOutpainting ?? imageOutpainting,
    imageCutout: overrides?.imageCutout ?? imageCutout,
    imageRelight: overrides?.imageRelight ?? imageRelight,
    imageAnglePreset: overrides?.imageAnglePreset ?? imageAnglePreset,
    imageOutpaintRatio: overrides?.imageOutpaintRatio ?? imageOutpaintRatio,
    imageOutpaintOffsetX: overrides?.imageOutpaintOffsetX ?? imageOutpaintOffsetX,
    imageOutpaintOffsetY: overrides?.imageOutpaintOffsetY ?? imageOutpaintOffsetY,
  });

  const emitProcessedResult = useCallback(async (overrides?: Partial<ImageVisualState>) => {
    if (!displayUrl || !onEmitProcessedImage) return;
    const next = composeVisualState(overrides);
    try {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('image load failed'));
        image.src = displayUrl;
      });

      const baseW = Math.max(1, image.naturalWidth || 1024);
      const baseH = Math.max(1, image.naturalHeight || 1024);
      const targetRatio =
        next.imageOutpaintRatio === 'original'
          ? baseW / baseH
          : OUTPAINT_RATIO_MAP[next.imageOutpaintRatio];

      let canvasW = baseW;
      let canvasH = baseH;
      if (next.imageOutpainting) {
        if (baseW / baseH > targetRatio) {
          canvasH = Math.round(baseW / targetRatio);
        } else {
          canvasW = Math.round(baseH * targetRatio);
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(canvasW);
      canvas.height = Math.round(canvasH);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (next.imageOutpainting) {
        const grd = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.08,
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.65
        );
        grd.addColorStop(0, 'rgba(255,255,255,0.06)');
        grd.addColorStop(1, 'rgba(0,0,0,0.18)');
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      const filters: string[] = [];
      if (next.imageEnhanced) filters.push('contrast(1.12)', 'saturate(1.08)', 'brightness(1.02)');
      if (next.imageRelight) filters.push('brightness(1.08)', 'drop-shadow(0 0 18px rgba(255,235,160,0.22))');
      if (next.imageCutout) filters.push('contrast(1.2)', 'saturate(1.18)');
      if (next.imageRedraw) filters.push('saturate(1.15)', 'contrast(1.06)');
      if (next.imageEraseMode) filters.push('grayscale(0.08)');
      ctx.filter = filters.length > 0 ? filters.join(' ') : 'none';

      const angleSkew = next.imageAnglePreset === 1 ? -0.12 : next.imageAnglePreset === 2 ? 0.12 : 0;
      const drawW = baseW;
      const drawH = baseH;

      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.transform(1, 0, angleSkew, 1, 0, 0);
      ctx.scale(next.imageFlipX ? -1 : 1, 1);
      ctx.rotate((next.imageRotation * Math.PI) / 180);
      ctx.scale(next.imageScale, next.imageScale);

      if (next.imageCutout) {
        const rx = Math.min(drawW, drawH) * 0.045;
        const x = -drawW / 2;
        const y = -drawH / 2;
        const w = drawW;
        const h = drawH;
        ctx.beginPath();
        ctx.moveTo(x + rx, y);
        ctx.lineTo(x + w - rx, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rx);
        ctx.lineTo(x + w, y + h - rx);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rx, y + h);
        ctx.lineTo(x + rx, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rx);
        ctx.lineTo(x, y + rx);
        ctx.quadraticCurveTo(x, y, x + rx, y);
        ctx.closePath();
        ctx.clip();
      }

      const maxOffsetX = Math.max(0, (canvas.width - drawW) / 2);
      const maxOffsetY = Math.max(0, (canvas.height - drawH) / 2);
      const offsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, next.imageOutpaintOffsetX));
      const offsetY = Math.max(-maxOffsetY, Math.min(maxOffsetY, next.imageOutpaintOffsetY));

      ctx.drawImage(image, -drawW / 2 + offsetX, -drawH / 2 + offsetY, drawW, drawH);
      ctx.restore();

      const resultUrl = canvas.toDataURL('image/png');
      const nextUrls = Array.from(new Set([...normalizedUrls, resultUrl]));
      onImageUpdate?.({
        imageUrls: nextUrls,
        imageActiveIndex: Math.max(0, nextUrls.length - 1),
        url: resultUrl,
        thumbnail: resultUrl,
      });
      onEmitProcessedImage(resultUrl);
    } catch {
      // CORS/解码失败时回退到原图
      onEmitProcessedImage(displayUrl);
    }
  }, [
    displayUrl,
    onEmitProcessedImage,
    normalizedUrls,
    onImageUpdate,
    imageFit,
    imageScale,
    imageRotation,
    imageFlipX,
    imageEnhanced,
    imageRedraw,
    imageEraseMode,
    imageOutpainting,
    imageCutout,
    imageRelight,
    imageAnglePreset,
    imageOutpaintRatio,
    imageOutpaintOffsetX,
    imageOutpaintOffsetY,
  ]);

  const updateImageState = useCallback((updates: ImageDisplayUpdates, emitResult: boolean = true) => {
    onImageUpdate?.(updates);
    if (emitResult) {
      void emitProcessedResult(updates);
    }
  }, [onImageUpdate, emitProcessedResult]);

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => onUploadImage?.(file));
    e.target.value = '';
  };

  const toggleEnhanced = () => {
    updateImageState({ imageEnhanced: !imageEnhanced });
  };

  const toggleOutpainting = () => {
    updateImageState({
      imageOutpainting: !imageOutpainting,
      imageFit: !imageOutpainting ? 'contain' : imageFit,
      imageOutpaintOffsetX: 0,
      imageOutpaintOffsetY: 0,
    }, false);
  };

  const toggleRelight = () => {
    updateImageState({ imageRelight: !imageRelight });
  };

  const fitNodeToImage = () => {
    if (!displayUrl || !previewAspectRatio || imageOutpainting) return;
    const frame = previewFrameRef.current;
    const node = frame?.closest('.image-display-node') as HTMLElement | null;
    if (!frame || !node) return;

    const frameWidth = frame.clientWidth;
    const frameHeight = frame.clientHeight;
    if (!frameWidth || !frameHeight) return;

    const { width: nextWidth, height: nextHeight } = computeBestAspectFitNodeSize({
      nodeWidth: node.clientWidth,
      nodeHeight: node.clientHeight,
      frameWidth,
      frameHeight,
      aspectRatio: previewAspectRatio,
      preferredAxis: 'auto',
      minNodeWidth: 220,
      minNodeHeight: 200,
    });

    lastAutoResizeSizeRef.current = { width: nextWidth, height: nextHeight };
    onImageUpdate?.({ width: nextWidth, height: nextHeight, imageAspectLockAxis: 'auto' });
  };

  const resetImageAdjustments = () => {
    updateImageState({
      imageFit: 'contain',
      imageScale: 1,
      imageRotation: 0,
      imageFlipX: false,
      imageEnhanced: false,
      imageRedraw: false,
      imageEraseMode: false,
      imageOutpainting: false,
      imageCutout: false,
      imageRelight: false,
      imageAnglePreset: 0,
      imageOutpaintRatio: 'original',
      imageOutpaintOffsetX: 0,
      imageOutpaintOffsetY: 0,
      imageAspectLockAxis: 'auto',
    });
  };

  const nextOutpaintRatio = () => {
    const idx = OUTPAINT_RATIOS.indexOf(imageOutpaintRatio);
    const next = OUTPAINT_RATIOS[(idx + 1) % OUTPAINT_RATIOS.length];
    updateImageState({ imageOutpaintRatio: next }, false);
  };

  const handleOutpaintMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!imageOutpainting || !displayUrl) return;
    outpaintDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      baseX: imageOutpaintOffsetX,
      baseY: imageOutpaintOffsetY,
    };
    setIsOutpaintDragging(true);
  };

  const handleOutpaintMouseMove = (e: React.MouseEvent) => {
    if (!isOutpaintDragging || !outpaintDragRef.current || !outpaintStageRef.current) return;
    e.stopPropagation();
    const rect = outpaintStageRef.current.getBoundingClientRect();
    const dx = e.clientX - outpaintDragRef.current.startX;
    const dy = e.clientY - outpaintDragRef.current.startY;
    const maxOffsetX = rect.width * 0.22;
    const maxOffsetY = rect.height * 0.22;
    updateImageState({
      imageOutpaintOffsetX: Math.max(-maxOffsetX, Math.min(maxOffsetX, outpaintDragRef.current.baseX + dx)),
      imageOutpaintOffsetY: Math.max(-maxOffsetY, Math.min(maxOffsetY, outpaintDragRef.current.baseY + dy)),
    }, false);
  };

  const stopOutpaintDrag = () => {
    setIsOutpaintDragging(false);
    outpaintDragRef.current = null;
  };

  useEffect(() => {
    if (!imageOutpainting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        updateImageState({ imageOutpainting: false }, false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        void emitProcessedResult();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imageOutpainting, updateImageState, emitProcessedResult]);

  const angleTransform =
    imageAnglePreset === 1
      ? 'perspective(900px) rotateY(-8deg)'
      : imageAnglePreset === 2
        ? 'perspective(900px) rotateY(8deg)'
        : '';

  const filterParts: string[] = [];
  if (imageEnhanced) {
    filterParts.push('contrast(1.12)', 'saturate(1.08)', 'brightness(1.02)');
  }
  if (imageRelight) {
    filterParts.push('brightness(1.08)', 'drop-shadow(0 0 18px rgba(255,235,160,0.22))');
  }
  if (imageCutout) {
    filterParts.push('contrast(1.2)', 'saturate(1.18)');
  }
  const composedFilter = filterParts.length > 0 ? filterParts.join(' ') : 'none';
  const shouldShowImageToolbar = showContextToolbar && !imageOutpainting && !!displayUrl;

  return (
    <div className="image-display-node">
      <div className="image-display-preview-title">Image</div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {shouldShowImageToolbar && (
        <ImageContextToolbar
          imageEnhanced={imageEnhanced}
          imageOutpainting={imageOutpainting}
          imageRelight={imageRelight}
          onToggleEnhanced={toggleEnhanced}
          onToggleOutpainting={toggleOutpainting}
          onToggleRelight={toggleRelight}
          onFitToImage={fitNodeToImage}
          onReset={resetImageAdjustments}
          onClear={() => onClearImage?.()}
        />
      )}

      <div className={`image-display-preview-frame ${showExternalGrid ? 'is-expanded-multi' : ''}`} ref={previewFrameRef}>

        <div className="image-display-actions">
          {imageCount > 1 && !imageOutpainting && (
            <button
              className="image-display-count-btn"
              onClick={toggleCollapsed}
              title={isCollapsed ? '展开图片列表' : '收起图片列表'}
            >
              <span>{imageCount}</span>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform 0.15s ease' }}>
                <path d="M2.5 4.5L6 8L9.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          )}
        </div>

        <div className="image-container">
          {displayUrl ? (
            imageOutpainting ? (
              <div
                ref={outpaintStageRef}
                className="outpaint-stage-wrap"
                onMouseMove={handleOutpaintMouseMove}
                onMouseUp={stopOutpaintDrag}
                onMouseLeave={stopOutpaintDrag}
              >
                <div className="outpaint-stage">
                  <div className="outpaint-frame">
                    <div className="outpaint-h outpaint-h-top" />
                    <div className="outpaint-h outpaint-h-bottom" />
                    <div className="outpaint-h outpaint-h-left" />
                    <div className="outpaint-h outpaint-h-right" />
                    <img
                      src={displayUrl}
                      alt="图像内容"
                      draggable={false}
                      onDragStart={preventNativeImageDrag}
                      className="image-display image-display-outpaint"
                      style={{
                        transform: `translate(${imageOutpaintOffsetX}px, ${imageOutpaintOffsetY}px)`,
                        cursor: isOutpaintDragging ? 'grabbing' : 'grab',
                      }}
                      onMouseDown={handleOutpaintMouseDown}
                    />
                  </div>
                </div>

                <div className="outpaint-bottom-bar" onMouseDown={(e) => e.stopPropagation()}>
                  <button className="outpaint-btn" onClick={() => updateImageState({ imageOutpainting: false }, false)} title="退出扩图">×</button>
                  <button className="outpaint-btn" onClick={nextOutpaintRatio} title="切换比例">Ratio {imageOutpaintRatio}</button>
                  <span className="outpaint-hint">Drag to outpaint</span>
                  <div className="outpaint-spacer" />
                  <span className="outpaint-chip">1K</span>
                  <span className="outpaint-chip">x1</span>
                  <span className="outpaint-chip outpaint-chip-strong">PRO</span>
                  <button className="outpaint-apply-btn" onClick={() => void emitProcessedResult()} title="应用扩图 (Enter)" disabled={!displayUrl}>
                    ↑
                  </button>
                </div>
              </div>
            ) : (
            <img
              src={displayUrl}
              alt="图像内容"
              draggable={false}
              onDragStart={preventNativeImageDrag}
              className="image-display"
              style={{
                objectFit: imageOutpainting ? 'contain' : imageFit,
                width: imageOutpainting ? '88%' : '100%',
                height: imageOutpainting ? '88%' : '100%',
                margin: imageOutpainting ? '6%' : '0',
                transform: `${angleTransform} ${imageFlipX ? 'scaleX(-1)' : ''} scale(${imageScale}) rotate(${imageRotation}deg)`.trim(),
                filter: composedFilter,
                borderRadius: imageCutout ? '14px' : undefined,
              }}
            />
            )
          ) : (
            <button className="image-empty-placeholder image-empty-placeholder-btn" onClick={handleUploadClick} title="点击上传图片">
              <svg width="42" height="42" viewBox="0 0 42 42" fill="none">
                <rect x="3" y="5" width="36" height="30" rx="6" stroke="currentColor" strokeWidth="2"/>
                <circle cx="14" cy="16" r="3" fill="currentColor"/>
                <path d="M5 31L13 22L19 27L27 19L37 28" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>暂无图像，点击上传</span>
            </button>
          )}
          {sourceId && (
            <div className="source-badge">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1"/>
                <path d="M5 2.5V5L6.5 6.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
              </svg>
              AI生成
            </div>
          )}
        </div>
        {showExternalGrid && (
          <div
            className={`media-external-grid side-${externalGridSide}`}
            style={externalGridWidth ? { width: `${externalGridWidth}px` } : undefined}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={externalGridClassName}>
              {expandedGridImages.map((imgUrl, idx) => {
                const isActive = idx === safeExternalActiveIndex;
                const hiddenCount = imageCount > 4 && idx === 3 ? imageCount - 4 : 0;
                return (
                  <button
                    key={`${imgUrl}-${idx}`}
                    className={`media-grid-item ${isActive ? 'active' : ''} ${expandedGridImages.length === 3 && idx === 2 && !isExternalGridCompact ? 'is-third' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectImageAt(idx);
                    }}
                    title={`设为主图 ${idx + 1}`}
                  >
                    <img src={imgUrl} alt={`图片 ${idx + 1}`} className="media-grid-image" draggable={false} onDragStart={preventNativeImageDrag} />
                    {hiddenCount > 0 && <div className="media-grid-more">+{hiddenCount}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {prompt && (
        <div className="prompt-display">
          <span className="prompt-label">提示词:</span>
          <span className="prompt-text">{prompt}</span>
        </div>
      )}

    </div>
  );
};
