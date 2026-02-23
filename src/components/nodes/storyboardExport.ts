import { StoryboardShot } from '../../types';

/* ── Download helper ── */

const downloadBlob = (blob: Blob, filename: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
};

/* ── Export functions ── */

export const exportShotsAsJSON = (shots: StoryboardShot[]) => {
    const blob = new Blob([JSON.stringify(shots, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'storyboard.json');
};

export const exportShotsAsCSV = (shots: StoryboardShot[]) => {
    const headers = [
        'shotNumber', 'sceneLabel', 'visualDescription', 'contentDescription',
        'startSeconds', 'endSeconds', 'durationSeconds',
        'shotSize', 'cameraAngle', 'cameraMovement', 'focalDepth',
        'lighting', 'music', 'dialogue',
    ];
    const rows = shots.map((s) =>
        headers.map((h) => {
            const v = String((s as unknown as Record<string, unknown>)[h] ?? '');
            return v.includes(',') || v.includes('"') || v.includes('\n')
                ? `"${v.replace(/"/g, '""')}"`
                : v;
        }).join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'storyboard.csv');
};

export const exportShotsAsMarkdown = (shots: StoryboardShot[]) => {
    const md = shots.map((s) => [
        `### Shot #${s.shotNumber} — ${s.sceneLabel}`,
        `**Visual:** ${s.visualDescription}`,
        `**Content:** ${s.contentDescription}`,
        `**Timing:** ${s.startSeconds}s → ${s.endSeconds ?? ''}s (${s.durationSeconds}s)`,
        [s.shotSize, s.cameraAngle, s.cameraMovement, s.focalDepth, s.lighting]
            .filter(Boolean)
            .join(' · '),
    ].filter(Boolean).join('\n\n')).join('\n\n---\n\n');
    downloadBlob(new Blob([md], { type: 'text/markdown' }), 'storyboard.md');
};
