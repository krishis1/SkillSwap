import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_COST,
  MAX_OFFER_HORIZON_MS,
  MIN_COST,
  VALIDATION_LIMITS,
} from '../data/constants.js';
import { intervalsOverlap, toMs } from './dateUtils.js';

export function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeTitleKey(value) {
  return normalizeText(value).replace(/\s+/g, ' ').toLowerCase();
}

export function parseStrictInteger(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : NaN;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^-?\d+$/.test(trimmed)) return NaN;
    const parsed = Number(trimmed);
    return Number.isSafeInteger(parsed) ? parsed : NaN;
  }
  return NaN;
}

export function validateOfferInput(input, existingMentorOffers = [], nowMs = Date.now()) {
  const fieldErrors = {};
  const title = normalizeText(input?.title);
  const description = normalizeText(input?.description);
  const category = normalizeText(input?.category);
  const level = normalizeText(input?.level);
  const duration = parseStrictInteger(input?.duration);
  const cost = parseStrictInteger(input?.cost);

  if (!title) {
    fieldErrors.title = 'Title is required and cannot be empty or whitespace.';
  } else if (title.length < VALIDATION_LIMITS.TITLE_MIN) {
    fieldErrors.title = `Title must be at least ${VALIDATION_LIMITS.TITLE_MIN} characters.`;
  } else if (title.length > VALIDATION_LIMITS.TITLE_MAX) {
    fieldErrors.title = `Title must be ${VALIDATION_LIMITS.TITLE_MAX} characters or fewer.`;
  } else {
    const candidateKey = normalizeTitleKey(title);
    const hasDuplicateTitle = existingMentorOffers.some(
      (offer) => normalizeTitleKey(offer.title) === candidateKey
    );
    if (hasDuplicateTitle) {
      fieldErrors.title = 'You already have an offer with this title.';
    }
  }

  if (description.length > VALIDATION_LIMITS.DESCRIPTION_MAX) {
    fieldErrors.description = `Description must be ${VALIDATION_LIMITS.DESCRIPTION_MAX} characters or fewer.`;
  }

  if (!CATEGORIES.includes(category)) {
    fieldErrors.category = 'Please choose a valid category.';
  }

  if (!LEVELS.includes(level)) {
    fieldErrors.level = 'Please choose Beginner, Intermediate, or Advanced.';
  }

  if (!DURATIONS.includes(duration)) {
    fieldErrors.duration = 'Duration must be 30 or 60 minutes.';
  }

  if (!Number.isInteger(cost) || cost < MIN_COST || cost > MAX_COST) {
    fieldErrors.cost = `Cost must be an integer between ${MIN_COST} and ${MAX_COST} credits.`;
  }

  const rawSlots = Array.isArray(input?.slots) ? input.slots : [];
  const validSlotTimestamps = [];

  if (rawSlots.length === 0) {
    fieldErrors.slots = 'Add at least one valid future slot within the next 7 days.';
  } else if (rawSlots.length > VALIDATION_LIMITS.MAX_SLOTS_PER_OFFER) {
    fieldErrors.slots = `A maximum of ${VALIDATION_LIMITS.MAX_SLOTS_PER_OFFER} slots is allowed per offer.`;
  } else {
    const slotDuration = DURATIONS.includes(duration) ? duration : 30;
    for (let i = 0; i < rawSlots.length; i += 1) {
      const candidate = rawSlots[i]?.startTime ?? rawSlots[i];
      const ms = toMs(candidate);
      if (!Number.isFinite(ms)) {
        fieldErrors.slots = `Slot #${i + 1} has an invalid date or time.`;
        break;
      }
      if (ms <= nowMs) {
        fieldErrors.slots = `Slot #${i + 1} must be strictly in the future.`;
        break;
      }
      if (ms > nowMs + MAX_OFFER_HORIZON_MS) {
        fieldErrors.slots = `Slot #${i + 1} must be within the next 7 days.`;
        break;
      }
      const overlapsExistingSlot = validSlotTimestamps.some(
        (existingMs) =>
          existingMs === ms || intervalsOverlap(existingMs, slotDuration, ms, slotDuration)
      );
      if (overlapsExistingSlot) {
        fieldErrors.slots = 'Duplicate or overlapping slot times within the same offer are not allowed.';
        break;
      }
      validSlotTimestamps.push(ms);
    }
  }

  const errors = Object.values(fieldErrors);
  return {
    valid: errors.length === 0,
    errors,
    fieldErrors,
    cleanOffer:
      errors.length === 0
        ? {
            title,
            description: description || `${level} ${duration}-minute hands-on session in ${category}.`,
            category,
            level,
            duration,
            cost,
            slotTimestamps: validSlotTimestamps.sort((a, b) => a - b),
          }
        : null,
  };
}

export function validateRatingInput(score, feedback = '') {
  const errors = [];
  const parsed = parseStrictInteger(score);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
    errors.push('Rating must be an integer between 1 and 5.');
  }
  const cleanFeedback = normalizeText(feedback);
  if (cleanFeedback.length > VALIDATION_LIMITS.FEEDBACK_MAX) {
    errors.push(`Review comment must be ${VALIDATION_LIMITS.FEEDBACK_MAX} characters or fewer.`);
  }
  return {
    valid: errors.length === 0,
    errors,
    cleanScore: parsed,
    cleanFeedback,
  };
}
