import React, { useState, useRef, useEffect } from 'react';
import './VideoDisplayNode.css';

interface VideoDisplayNodeProps {
  id: string;
  title?: string;
  url?: string;
  thumbnail?: string;
  prompt?: string;
  sourceId?: string;
  duration?: number;
  onUploadVideo?: (file: File) => void;
}

export const VideoDisplayNode: React.FC<VideoDisplayNodeProps> = ({
  id: _id,
  title = 'Video',
  url,
  thumbnail,
  prompt,
  sourceId,
  duration = 5,
  onUploadVideo,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          if (prev >= duration) {
            setIsPlaying(false);
            return 0;
          }
          return prev + 0.1;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, duration]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentTime(parseFloat(e.target.value));
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const hasVideo = !!url;
  const thumbnailUrl =
    thumbnail ||
    'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400&h=300&fit=crop';

  const handleUploadClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (file) {
      onUploadVideo?.(file);
    }
    e.target.value = '';
  };

  const preventNativeDrag = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
  };

  return (
    <div className="video-display-node">
      <div className="video-display-preview-title">{title}</div>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="video-display-preview-frame">
        <div className="video-display-actions">
          <button
            className="video-display-action-btn"
            onClick={handleUploadClick}
            title="上传视频"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 9V3M7 3L4.5 5.5M7 3L9.5 5.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.5 9.5V10.5C2.5 11.328 3.172 12 4 12H10C10.828 12 11.5 11.328 11.5 10.5V9.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        <div className={`video-container ${hasVideo ? 'has-video' : 'no-video'}`}>
          <div className="video-preview">
            {hasVideo ? (
              <video
                ref={videoRef}
                src={url}
                className="video-thumbnail"
                controls
                muted={isMuted}
                draggable={false}
                onDragStart={preventNativeDrag}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <img
                  src={thumbnailUrl}
                  alt="Video thumbnail"
                  className="video-thumbnail"
                  draggable={false}
                  onDragStart={preventNativeDrag}
                />
                {!isPlaying && (
                  <button className="play-button" onClick={(e) => { e.stopPropagation(); togglePlay(); }}>
                    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                      <circle cx="16" cy="16" r="14" fill="rgba(255,255,255,0.9)"/>
                      <path d="M13 11L22 16L13 21V11Z" fill="#f43f5e"/>
                    </svg>
                  </button>
                )}
                {isPlaying && (
                  <div className="playing-indicator">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                )}
              </>
            )}
          </div>

          {!hasVideo && (
            <div className="video-controls">
              <button
                className="control-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                }}
                title={isPlaying ? '暂停' : '播放'}
              >
                {isPlaying ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                    <rect x="2" y="2" width="4" height="10" rx="1"/>
                    <rect x="8" y="2" width="4" height="10" rx="1"/>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                    <path d="M3 2L11 7L3 12V2Z"/>
                  </svg>
                )}
              </button>

              <button
                className="control-btn control-indicator"
                title={`${formatTime(currentTime)} / ${formatTime(duration)}`}
                onClick={(e) => e.stopPropagation()}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M7 4.3V7L8.8 8.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>

              <input
                type="range"
                min="0"
                max={duration}
                step="0.1"
                value={currentTime}
                onChange={handleSeek}
                className="progress-slider"
                onClick={(e) => e.stopPropagation()}
              />

              <button
                className="control-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted(!isMuted);
                }}
                title={isMuted ? '取消静音' : '静音'}
              >
                {isMuted ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                    <path d="M2 5H4L7 3V11L4 9H2V5ZM10 5L13 8M13 5L10 8" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
                    <path d="M2 5H4L7 3V11L4 9H2V5ZM9 5C9 5 10 6 10 7C10 8 9 9 9 9M11 3C11 3 13 5 13 7C13 9 11 11 11 11" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
            </div>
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
