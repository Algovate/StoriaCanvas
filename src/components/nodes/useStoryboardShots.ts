import { useCallback, useMemo } from 'react';
import { StoryboardColumnKey, StoryboardShot, StoryboardViewMode } from '../../types';
import { ensureShots, toDataUrl } from './storyboardUtils';

/* ── Timeline helper ── */

/** Recalculate startSeconds / endSeconds so shots are contiguous in time. */
const recalcTimeline = (shots: StoryboardShot[]): StoryboardShot[] => {
    let cursor = 0;
    return shots.map((s) => {
        const start = cursor;
        const dur = Math.max(1, s.durationSeconds || 1);
        cursor = start + dur;
        return { ...s, startSeconds: start, endSeconds: cursor, durationSeconds: dur };
    });
};

/* ── Hook ── */

interface StoryboardOnChange {
    (updates: {
        shots?: StoryboardShot[];
        viewMode?: StoryboardViewMode;
        columns?: StoryboardColumnKey[];
    }): void;
}

export function useStoryboardShots(
    shots: StoryboardShot[] | undefined,
    onChange: StoryboardOnChange | undefined,
) {
    const normalizedShots = useMemo(() => ensureShots(shots), [shots]);

    const totalDuration = useMemo(
        () => normalizedShots.reduce((sum, s) => sum + (s.durationSeconds || 0), 0),
        [normalizedShots],
    );

    const sceneCount = useMemo(
        () => new Set(normalizedShots.map((s) => s.sceneLabel).filter(Boolean)).size,
        [normalizedShots],
    );

    /* ── Shot CRUD ── */

    const commitShots = useCallback(
        (next: StoryboardShot[]) => onChange?.({ shots: next }),
        [onChange],
    );

    const updateShot = useCallback(
        (shotId: string, updates: Partial<StoryboardShot>) => {
            let next = normalizedShots.map((s) => (s.id === shotId ? { ...s, ...updates } : s));
            const timingChanged =
                'durationSeconds' in updates || 'startSeconds' in updates || 'endSeconds' in updates;
            if (timingChanged) next = recalcTimeline(next);
            commitShots(next);
        },
        [normalizedShots, commitShots],
    );

    const addShot = useCallback(() => {
        const last = normalizedShots[normalizedShots.length - 1];
        const nextShot: StoryboardShot = {
            id: `shot-${Date.now()}`,
            shotNumber: (last?.shotNumber || normalizedShots.length) + 1,
            visualDescription: '',
            contentDescription: '',
            startSeconds: 0,
            endSeconds: 0,
            durationSeconds: last?.durationSeconds || 5,
            sceneLabel: `Scene ${normalizedShots.length + 1}`,
            shotSize: '',
            cameraAngle: '',
            cameraMovement: '',
            focalDepth: '',
            lighting: '',
            music: '',
            dialogue: '',
        };
        commitShots(recalcTimeline([...normalizedShots, nextShot]));
    }, [normalizedShots, commitShots]);

    const removeShot = useCallback(
        (shotId: string) => {
            if (normalizedShots.length <= 1) return;
            const next = normalizedShots.filter((s) => s.id !== shotId);
            commitShots(recalcTimeline(next));
        },
        [normalizedShots, commitShots],
    );

    const duplicateShot = useCallback(
        (shotId: string) => {
            const idx = normalizedShots.findIndex((s) => s.id === shotId);
            if (idx < 0) return;
            const source = normalizedShots[idx];
            const clone: StoryboardShot = {
                ...source,
                id: `shot-${Date.now()}`,
                shotNumber: source.shotNumber + 1,
                firstFrameImage: source.firstFrameImage,
                videoNodeId: undefined,
                videoStatus: undefined,
            };
            const next = [...normalizedShots];
            next.splice(idx + 1, 0, clone);
            const renumbered = next.map((s, i) => ({ ...s, shotNumber: i + 1 }));
            commitShots(recalcTimeline(renumbered));
        },
        [normalizedShots, commitShots],
    );

    const moveShot = useCallback(
        (shotId: string, direction: 'up' | 'down') => {
            const idx = normalizedShots.findIndex((s) => s.id === shotId);
            if (idx < 0) return;
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (targetIdx < 0 || targetIdx >= normalizedShots.length) return;
            const next = [...normalizedShots];
            [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
            const renumbered = next.map((s, i) => ({ ...s, shotNumber: i + 1 }));
            commitShots(recalcTimeline(renumbered));
        },
        [normalizedShots, commitShots],
    );

    const handleUploadFrame = useCallback(
        async (shotId: string, file: File | null) => {
            if (!file) return;
            try {
                const url = await toDataUrl(file);
                if (url) updateShot(shotId, { firstFrameImage: url });
            } catch {
                /* ignore upload errors */
            }
        },
        [updateShot],
    );

    const resetAllShots = useCallback(() => {
        commitShots(ensureShots(undefined));
    }, [commitShots]);

    return {
        normalizedShots,
        totalDuration,
        sceneCount,
        updateShot,
        addShot,
        removeShot,
        duplicateShot,
        moveShot,
        handleUploadFrame,
        resetAllShots,
        commitShots,
    } as const;
}
