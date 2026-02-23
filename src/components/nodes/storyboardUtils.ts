import React from 'react';
import { StoryboardColumnKey, StoryboardShot } from '../../types';

/* ─── Types ─── */
export type ShotUpdate = Partial<StoryboardShot>;

export type StoryboardColumnConfig = {
    key: StoryboardColumnKey;
    label: string;
};

/* ─── Constants ─── */
export const STORYBOARD_COLUMNS: StoryboardColumnConfig[] = [
    { key: 'shotNumber', label: 'Shot number' },
    { key: 'firstFrameImage', label: 'First frame image' },
    { key: 'visualDescription', label: 'Visual description' },
    { key: 'contentDescription', label: 'Content description' },
    { key: 'startSeconds', label: 'Start seconds' },
    { key: 'endSeconds', label: 'End second' },
    { key: 'durationSeconds', label: 'Duration seconds' },
    { key: 'shotSize', label: 'Shot Size' },
    { key: 'cameraAngle', label: 'Camera Angle' },
    { key: 'cameraMovement', label: 'Camera Movement' },
    { key: 'focalDepth', label: 'Focal Length & Depth of Field' },
    { key: 'lighting', label: 'Lighting' },
    { key: 'music', label: 'Music' },
    { key: 'dialogue', label: 'Dialogue & Voice-over' },
];

export const DEFAULT_SHOT: StoryboardShot = {
    id: 'shot-1',
    shotNumber: 1,
    visualDescription: 'A low-angle shot of three woolly mammoths walking forward in deep snow.',
    contentDescription: 'Three woolly mammoths walk powerfully toward camera, kicking up heavy snow.',
    startSeconds: 0,
    endSeconds: 10,
    durationSeconds: 10,
    sceneLabel: 'Scene 1',
    shotSize: 'LS (Long Shot)',
    cameraAngle: 'Low-Angle',
    cameraMovement: 'Static, with the subjects moving',
    focalDepth: 'Deep Focus, keeping the mammoths and distant mountains clear',
    lighting: 'Natural Light',
    music: 'Grand, cinema',
    dialogue: 'None',
};

/* ─── Event helpers ─── */
export const stopPointerDown = (e: React.MouseEvent<HTMLElement>) => e.stopPropagation();

export const stopAndRun = (e: React.MouseEvent<HTMLElement>, fn: () => void) => {
    e.stopPropagation();
    fn();
};

/* ─── Data helpers ─── */
export const ensureShots = (shots?: StoryboardShot[]): StoryboardShot[] => {
    if (!shots || shots.length === 0) return [DEFAULT_SHOT];
    return shots.map((shot, index) => ({
        id: shot.id || `shot-${index + 1}`,
        shotNumber: Number.isFinite(shot.shotNumber) ? shot.shotNumber : index + 1,
        firstFrameImage: shot.firstFrameImage,
        visualDescription: shot.visualDescription || '',
        contentDescription: shot.contentDescription || '',
        startSeconds: Number.isFinite(shot.startSeconds) ? shot.startSeconds : index * 5,
        endSeconds: Number.isFinite(shot.endSeconds)
            ? Number(shot.endSeconds)
            : (Number.isFinite(shot.startSeconds) ? shot.startSeconds : index * 5) +
            (Number.isFinite(shot.durationSeconds) ? shot.durationSeconds : 5),
        durationSeconds: Number.isFinite(shot.durationSeconds) ? shot.durationSeconds : 5,
        sceneLabel: shot.sceneLabel || `Scene ${index + 1}`,
        shotSize: shot.shotSize || '',
        cameraAngle: shot.cameraAngle || '',
        cameraMovement: shot.cameraMovement || '',
        focalDepth: shot.focalDepth || '',
        lighting: shot.lighting || '',
        music: shot.music || '',
        dialogue: shot.dialogue || '',
    }));
};

export const toDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
