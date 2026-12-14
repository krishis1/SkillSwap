export function toMs(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : NaN;
  }
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : NaN;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : NaN;
  }
  return NaN;
}

export function formatDateTime(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return 'Invalid date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatShortDate(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return 'Invalid date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatTimeOnly(value) {
  const ms = toMs(value);
  if (!Number.isFinite(ms)) return '--:--';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatTimeRange(startValue, durationMinutes) {
  const startMs = toMs(startValue);
  if (!Number.isFinite(startMs)) return 'Invalid schedule';
  const endMs = startMs + durationMinutes * 60 * 1000;
  const datePart = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(startMs));
  return `${datePart}, ${formatTimeOnly(startMs)} – ${formatTimeOnly(endMs)}`;
}

export function formatRelativeTime(targetValue, nowMs = Date.now()) {
  const targetMs = toMs(targetValue);
  if (!Number.isFinite(targetMs)) return '';
  const diffMs = targetMs - nowMs;
  const absMins = Math.round(Math.abs(diffMs) / 60000);

  if (absMins < 1) return diffMs >= 0 ? 'starting now' : 'just started';
  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  if (hours < 24) {
    const label = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const dayLabel = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  return diffMs >= 0 ? `in ${dayLabel}` : `${dayLabel} ago`;
}

/**
 * Real-time countdown helper for upcoming booked sessions.
 */
export function formatCountdown(targetValue, nowMs = Date.now()) {
  const targetMs = toMs(targetValue);
  if (!Number.isFinite(targetMs)) return '';
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return `Started ${formatRelativeTime(targetMs, nowMs)}`;
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

/**
 * Half-open interval overlap check: [startA, endA) and [startB, endB).
 * Back-to-back sessions where endA === startB do NOT overlap and remain valid.
 */
export function intervalsOverlap(startA, durationAMin, startB, durationBMin) {
  const a0 = toMs(startA);
  const b0 = toMs(startB);
  if (!Number.isFinite(a0) || !Number.isFinite(b0)) return false;
  const a1 = a0 + durationAMin * 60 * 1000;
  const b1 = b0 + durationBMin * 60 * 1000;
  return a0 < b1 && b0 < a1;
}

export function toLocalDateInputValue(ms) {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toLocalTimeInputValue(ms) {
  const d = new Date(ms);
  const h = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${min}`;
}

export function combineLocalDateAndTime(dateStr, timeStr) {
  if (!dateStr || !timeStr) return NaN;
  const matchDate = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const matchTime = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!matchDate || !matchTime) return NaN;
  const [, y, m, d] = matchDate;
  const [, hh, mm] = matchTime;
  const local = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), 0, 0);
  const ms = local.getTime();
  // Guard against calendar overflow like Feb 31 rolling into March
  if (
    local.getFullYear() !== Number(y) ||
    local.getMonth() !== Number(m) - 1 ||
    local.getDate() !== Number(d)
  ) {
    return NaN;
  }
  return Number.isFinite(ms) ? ms : NaN;
}
