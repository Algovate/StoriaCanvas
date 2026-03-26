import { useEffect } from 'react';
import { CanvasItem, Connection } from '@/types';
import { getItemUrl, getItemThumbnail, getItemContent, getItemPrompt } from '@/lib/canvas/canvasItemHelpers';
import { extractVideoGenInputs, shouldUpdateVideoGen, buildUpdatedVideoGen } from '@/lib/utils/videoGenSync';

interface UseCanvasSyncParams {
  items: CanvasItem[];
  setItems: React.Dispatch<React.SetStateAction<CanvasItem[]>>;
  connections: Connection[];
}

/**
 * Hook to sync generation node inputs (image-gen, video-gen, text-gen) 
 * based on active connections.
 */
export function useCanvasSync({ items, setItems, connections }: UseCanvasSyncParams) {
  useEffect(() => {
    setItems(prev => {
      const sourceMediaById = new Map<string, string>();
      const sourceTextById = new Map<string, string>();
      prev.forEach(item => {
        const media = getItemUrl(item) || getItemThumbnail(item);
        if (media) sourceMediaById.set(item.id, media);
        const textSeed = getItemContent(item) || getItemPrompt(item);
        if (textSeed) sourceTextById.set(item.id, textSeed);
      });

      let changed = false;
      const next = prev.map(item => {
        if (item.type !== 'image-gen' && item.type !== 'video-gen' && item.type !== 'text-gen') return item;

        const inbound = connections.filter(conn => conn.targetId === item.id);

        if (item.type === 'image-gen') {
          // Accumulate all connected images
          const imageRefs: string[] = [];
          inbound.forEach(conn => {
            const media = sourceMediaById.get(conn.sourceId);
            if (!media) return;
            if (!conn.targetPort || conn.targetPort === 'input') {
              imageRefs.push(media);
            }
          });

          const uniqueRefs = Array.from(new Set(imageRefs));
          const prevRefs = item.inputImages?.map(img => img.url) || [];

          const refsChanged =
            prevRefs.length !== uniqueRefs.length ||
            !prevRefs.every((url, idx) => url === uniqueRefs[idx]);

          const refConn = inbound.find(conn => !conn.targetPort || conn.targetPort === 'input');
          const seed = refConn ? sourceTextById.get(refConn.sourceId) : undefined;

          const firstImage = uniqueRefs[0];
          const prevPrimaryImage = prevRefs[0];

          if (!refsChanged && (prevPrimaryImage === firstImage) && (item.prompt === seed || !seed)) {
            return item;
          }

          changed = true;
          return {
            ...item,
            inputImages: uniqueRefs.map((url, index) => ({ id: `img-${index}`, url })),
            ...(seed ? { prompt: seed } : {}),
            sourceId: refConn?.sourceId,
          } as CanvasItem;
        }

        if (item.type === 'text-gen') {
          const inboundConns = connections.filter(c => c.targetId === item.id);
          let nextInputVideoUrl: string | undefined;
          const nextInputImages: string[] = [];

          inboundConns.forEach(conn => {
            const sid = conn.sourceId;
            const media = sourceMediaById.get(sid);
            if (media) {
              const sourceItem = prev.find(i => i.id === sid);
              const isVideo = sourceItem && (sourceItem.type.startsWith('video') || sourceItem.type === 'video');
              if (isVideo) {
                if (!nextInputVideoUrl) nextInputVideoUrl = media;
              } else {
                nextInputImages.push(media);
              }
            }
          });

          const refConn = inboundConns.find(conn => !conn.targetPort || conn.targetPort === 'input');
          const seed = refConn ? sourceTextById.get(refConn.sourceId) : undefined;
          const primarySourceId = refConn ? refConn.sourceId : undefined;

          const vidChanged = item.inputVideoUrl !== nextInputVideoUrl;
          const prevImages = item.inputImages?.map(i => i.url) || [];
          const uniqueImages = Array.from(new Set(nextInputImages));
          const listChanged = prevImages.length !== uniqueImages.length || !prevImages.every((u, i) => u === uniqueImages[i]);
          const promptChanged = item.prompt !== seed;

          if (!vidChanged && !listChanged && !promptChanged && item.sourceId === primarySourceId) {
            return item;
          }

          changed = true;
          return {
            ...item,
            sourceId: primarySourceId,
            prompt: seed,
            inputVideoUrl: nextInputVideoUrl,
            inputImages: uniqueImages.map((url, i) => ({ id: `img-${i}`, url })),
          } as CanvasItem;
        }

        // video-gen: Mixed inputs (Image, Video, Audio)
        const inputs = extractVideoGenInputs(inbound, prev, sourceMediaById);
        const refConn = inbound.find(conn => !conn.targetPort || conn.targetPort === 'input');
        const seedText = refConn ? sourceTextById.get(refConn.sourceId) : undefined;

        if (!shouldUpdateVideoGen(item, inputs, seedText)) {
          return item;
        }

        changed = true;
        return buildUpdatedVideoGen(item, inputs, seedText);
      });

      return changed ? next : prev;
    });
  }, [items, connections, setItems]);
}
