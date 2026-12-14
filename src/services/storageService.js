import { STORAGE_KEY } from '../data/constants.js';
import { createSeedState } from '../data/seedData.js';

function isValidPersistedState(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  if (
    !Array.isArray(candidate.members) ||
    candidate.members.length === 0 ||
    !Array.isArray(candidate.offers) ||
    !Array.isArray(candidate.bookings) ||
    !Array.isArray(candidate.ledger) ||
    !Array.isArray(candidate.ratings)
  ) {
    return false;
  }
  return true;
}

/**
 * Initialize state in localStorage once. On subsequent reloads, preserves stored state
 * and repairs stale selectedMemberId if needed.
 */
export function loadOrInitializeState(storage = globalThis.localStorage, nowMs = Date.now()) {
  if (!storage) {
    return createSeedState(nowMs);
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidPersistedState(parsed)) {
        const hasMember = parsed.members.some((m) => m.id === parsed.selectedMemberId);
        const normalized = hasMember
          ? parsed
          : { ...parsed, selectedMemberId: parsed.members[0].id };
        if (!hasMember) {
          storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        }
        return normalized;
      }
    }
  } catch {
    // Fall back to clean seed initialization if storage is corrupt or unreadable.
  }

  const fresh = createSeedState(nowMs);
  saveState(fresh, storage);
  return fresh;
}

export function saveState(state, storage = globalThis.localStorage) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function resetDemoState(storage = globalThis.localStorage, nowMs = Date.now()) {
  const fresh = createSeedState(nowMs);
  saveState(fresh, storage);
  return fresh;
}
