export function cycleInList<T>(current: T, values: readonly T[]): T {
  const idx = values.indexOf(current);
  if (idx < 0) return values[0];
  return values[(idx + 1) % values.length];
}

