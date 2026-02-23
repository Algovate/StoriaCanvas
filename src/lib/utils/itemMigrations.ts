import { CanvasItem } from '@/types';
import { normalizeTableData, parseTableContent } from './tableData';

export const migrateLegacyItem = (item: CanvasItem): CanvasItem => {
  const rawType = item.type as string | undefined;
  if (rawType === 'image-to-video-gen') {
    return {
      ...item,
      type: 'video-gen',
      inputImageUrl: (item as any).url || (item as any).inputImageUrl,
    };
  }

  if (rawType === 'table') {
    const tableData = (item as any).tableData;
    const content = (item as any).content;
    const nextTable = Array.isArray(tableData) && tableData.length > 0
      ? normalizeTableData(tableData)
      : parseTableContent(content);
    return {
      ...item,
      tableData: nextTable,
      content: undefined,
    } as any; // Cast return as any or CanvasItem, because tableData might not be in generic CanvasItem if TableItem is not updated
  }
  return item;
};
