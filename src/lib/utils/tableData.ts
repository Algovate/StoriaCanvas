export const DEFAULT_TABLE_DATA: string[][] = [
  ['Name', 'Value'],
  ['Row 1', '100'],
  ['Row 2', '200'],
];

export const normalizeTableData = (input?: string[][] | null): string[][] => {
  if (!input || input.length === 0) {
    return DEFAULT_TABLE_DATA.map(row => [...row]);
  }

  const rows = input.map(row => (Array.isArray(row) ? row.map(cell => `${cell ?? ''}`) : ['']));
  const maxCols = Math.max(2, ...rows.map(row => row.length));

  return rows.map(row => {
    const next = [...row];
    while (next.length < maxCols) next.push('');
    return next;
  });
};

export const parseTableContent = (raw?: string): string[][] => {
  if (!raw || !raw.trim()) return normalizeTableData(undefined);

  const parsed = raw
    .split('\n')
    .map(line => line.split('\t').map(cell => cell ?? ''));

  return normalizeTableData(parsed);
};

export const serializeTableContent = (table: string[][]): string =>
  normalizeTableData(table)
    .map(row => row.map(cell => cell.replace(/\t/g, ' ')).join('\t'))
    .join('\n');
