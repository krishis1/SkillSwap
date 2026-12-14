export function formatSignedCredits(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0';
  return num >= 0 ? `+${num}` : `${num}`;
}

export function formatCreditsLabel(amount) {
  const abs = Math.abs(Number(amount));
  return abs === 1 ? '1 credit' : `${amount} credits`;
}

export function formatAverageRating(avg, count) {
  if (!count || count <= 0 || avg === null || avg === undefined) {
    return 'No ratings';
  }
  return `${Number(avg).toFixed(1)} (${count})`;
}

export function buildLedgerCsv(entries) {
  const header = ['Ledger ID', 'Date ISO', 'Type', 'Session Ref', 'Signed Amount', 'Description'];
  const rows = entries.map((e) => [
    e.id,
    e.createdAt,
    e.type,
    e.bookingId,
    formatSignedCredits(e.amount),
    `"${String(e.description || '').replace(/"/g, '""')}"`,
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
