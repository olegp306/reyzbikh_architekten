export function formatCrmId(prefix: string, year: number, sequence: number): string {
  return `${prefix}-${year}-${String(sequence).padStart(3, "0")}`;
}

export function nextSequenceNumber(existingIds: string[], prefix: string, year: number): number {
  const marker = `${prefix}-${year}-`;
  const maxSequence = existingIds
    .filter((id) => id.startsWith(marker))
    .map((id) => Number(id.slice(marker.length)))
    .filter((sequence) => Number.isFinite(sequence))
    .reduce((highest, sequence) => Math.max(highest, sequence), 0);

  return maxSequence + 1;
}
