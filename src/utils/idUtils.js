/**
 * Generates collision-free sequential IDs like BK-1010, LD-1020, OF-1015.
 * Scans existing items so IDs remain unique even across localStorage reloads.
 */
export function nextSequentialId(prefix, existingItems = [], startAt = 1001) {
  let maxNum = startAt - 1;
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  for (const item of existingItems) {
    if (!item || typeof item.id !== 'string') continue;
    const match = pattern.exec(item.id);
    if (match) {
      const parsed = Number(match[1]);
      if (Number.isInteger(parsed) && parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }
  return `${prefix}-${maxNum + 1}`;
}
