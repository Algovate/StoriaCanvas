import React from 'react';
import './GenerationProgressOverlay.css';

interface GenerationProgressOverlayProps {
  progress: number;
  label: string;
}

export const GenerationProgressOverlay: React.FC<GenerationProgressOverlayProps> = ({
  progress,
  label,
}) => {
  const progressValue = Math.max(0, Math.min(100, progress));
  const stage =
    progressValue < 28
      ? 'Analyzing Prompt'
      : progressValue < 62
        ? 'Rendering Frames'
        : progressValue < 92
          ? 'Refining Details'
          : 'Finalizing';

  return (
    <div className="gen-progress-overlay" data-stage={stage}>
      <div className="gen-progress-backdrop" />
      <div className="gen-progress-scan" style={{ left: `${progressValue}%` }} />
      <div className="gen-progress-meta">
        <div className="gen-progress-info">
          <span className="gen-progress-label">{label} · {stage}</span>
          <span className="gen-progress-value">{Math.round(progressValue)}%</span>
        </div>
        <div className="gen-progress-bar-track">
          <div
            className="gen-progress-bar-fill"
            style={{ width: `${progressValue}%` }}
          />
        </div>
      </div>
    </div>
  );
};
