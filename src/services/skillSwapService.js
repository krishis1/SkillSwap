import {
  BOOKING_STATUS,
  CANCELLATION_FULL_REFUND_MS,
  INITIAL_CREDITS,
  LEDGER_TYPES,
  MAX_ACTIVE_BOOKINGS,
} from '../data/constants.js';
import { intervalsOverlap, toMs } from '../utils/dateUtils.js';
import { nextSequentialId } from '../utils/idUtils.js';
import { normalizeTitleKey, validateOfferInput, validateRatingInput } from '../utils/validationUtils.js';

/**
 * Derive a member's credit balance strictly from INITIAL_CREDITS (10) plus
 * the sum of all ledger entries belonging to that member.
 */
export function deriveMemberBalance(ledger, memberId) {
  let delta = 0;
  for (const entry of ledger) {
    if (entry.memberId === memberId) {
      delta += Number(entry.amount) || 0;
    }
  }
  return INITIAL_CREDITS + delta;
}

/**
 * Derive system-wide and per-member escrow + non-refunded cancellation pool
 * so total credits across all members + active escrow + non-refunded pool === members.length * 10.
 */
export function deriveCreditConservation(state, memberId = null) {
  const memberBalanceSum = state.members.reduce(
    (sum, m) => sum + deriveMemberBalance(state.ledger, m.id),
    0
  );

  let activeEscrowTotal = 0;
  let memberOutgoingEscrow = 0;
  let memberIncomingEscrow = 0;
  let nonRefundedCancellationTotal = 0;
  let memberRetainedCancellation = 0;

  for (const booking of state.bookings) {
    if (booking.status === BOOKING_STATUS.BOOKED) {
      activeEscrowTotal += booking.cost;
      if (memberId && booking.learnerId === memberId) {
        memberOutgoingEscrow += booking.cost;
      }
      if (memberId && booking.mentorId === memberId) {
        memberIncomingEscrow += booking.cost;
      }
    } else if (booking.status === BOOKING_STATUS.CANCELLED) {
      const retained = Number(booking.retainedAmount ?? Math.max(0, booking.cost - (booking.refundAmount || 0)));
      nonRefundedCancellationTotal += retained;
      if (memberId && booking.learnerId === memberId) {
        memberRetainedCancellation += retained;
      }
    }
  }

  const expectedTotal = state.members.length * INITIAL_CREDITS;
  const accountedTotal = memberBalanceSum + activeEscrowTotal + nonRefundedCancellationTotal;

  return {
    memberBalanceSum,
    activeEscrowTotal,
    nonRefundedCancellationTotal,
    expectedTotal,
    accountedTotal,
    isConserved: accountedTotal === expectedTotal,
    memberOutgoingEscrow,
    memberIncomingEscrow,
    memberRetainedCancellation,
  };
}

export function isSlotOccupied(bookings, slotId) {
  return bookings.some(
    (b) =>
      b.slotId === slotId &&
      (b.status === BOOKING_STATUS.BOOKED || b.status === BOOKING_STATUS.COMPLETED)
  );
}

export function getOfferAvailableSlots(offer, bookings, nowMs = Date.now()) {
  if (!offer || !Array.isArray(offer.slots)) return [];
  return offer.slots
    .filter((slot) => {
      const ms = toMs(slot.startTime);
      return Number.isFinite(ms) && ms > nowMs && !isSlotOccupied(bookings, slot.id);
    })
    .sort((a, b) => toMs(a.startTime) - toMs(b.startTime));
}

export function getOfferRatingStats(offerId, ratings) {
  const offerRatings = ratings.filter((r) => r.offerId === offerId);
  if (offerRatings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = offerRatings.reduce((acc, r) => acc + r.score, 0);
  return {
    average: Number((sum / offerRatings.length).toFixed(2)),
    count: offerRatings.length,
  };
}

export function getActiveLearnerBookings(bookings, learnerId) {
  return bookings.filter(
    (b) => b.learnerId === learnerId && b.status === BOOKING_STATUS.BOOKED
  );
}

export function filterAndSortOffers(offers, members, bookings, ratings, filters = {}, nowMs = Date.now()) {
  const query = (filters.search || '').trim().toLowerCase();
  const category = filters.category || 'All';
  const level = filters.level || 'All';
  const sortBy = filters.sortBy || 'recommended';

  const memberMap = new Map(members.map((m) => [m.id, m]));

  const enriched = offers
    .map((offer) => {
      const mentor = memberMap.get(offer.mentorId);
      const availableSlots = getOfferAvailableSlots(offer, bookings, nowMs);
      const ratingStats = getOfferRatingStats(offer.id, ratings);
      return {
        ...offer,
        mentorName: mentor ? mentor.name : 'Unknown Mentor',
        mentorRole: mentor ? mentor.role : '',
        mentorInitials: mentor ? mentor.initials : '??',
        mentorAccent: mentor ? mentor.accent : 'emerald',
        availableSlots,
        availableSlotCount: availableSlots.length,
        isFullyBooked: availableSlots.length === 0,
        ratingAverage: ratingStats.average,
        ratingCount: ratingStats.count,
      };
    })
    .filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (level !== 'All' && item.level !== level) return false;
      if (query) {
        const titleMatch = item.title.toLowerCase().includes(query);
        const mentorMatch = item.mentorName.toLowerCase().includes(query);
        if (!titleMatch && !mentorMatch) return false;
      }
      return true;
    });

  enriched.sort((a, b) => {
    switch (sortBy) {
      case 'cost-asc':
        return a.cost - b.cost || b.availableSlotCount - a.availableSlotCount;
      case 'cost-desc':
        return b.cost - a.cost || b.availableSlotCount - a.availableSlotCount;
      case 'rating-desc': {
        const ra = a.ratingAverage ?? -1;
        const rb = b.ratingAverage ?? -1;
        return rb - ra || b.ratingCount - a.ratingCount || a.cost - b.cost;
      }
      default:
        // Recommended: bookable offers first, then highest rating, then earliest slot
        if (a.isFullyBooked !== b.isFullyBooked) return a.isFullyBooked ? 1 : -1;
        return (b.ratingAverage ?? 0) - (a.ratingAverage ?? 0) || a.id.localeCompare(b.id);
    }
  });

  return enriched;
}

/**
 * Atomic booking operation. Checks all five booking guards before mutating state.
 */
export function bookSession(state, { learnerId, offerId, slotId }, nowMs = Date.now()) {
  const learner = state.members.find((m) => m.id === learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member no longer exists.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'This skill offer is no longer available.' };
  }

  // 1. Self-booking block
  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'Self-booking is disabled. You cannot book your own offer.' };
  }

  // Validate slot existence & stale selection
  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected slot was not found for this offer.' };
  }

  const slotStartMs = toMs(slot.startTime);
  // 2. Past or occupied slot block
  if (!Number.isFinite(slotStartMs) || slotStartMs <= nowMs) {
    return { ok: false, error: 'This time slot is in the past and cannot be booked.' };
  }
  if (isSlotOccupied(state.bookings, slot.id)) {
    return { ok: false, error: 'This time slot is already occupied by another booking.' };
  }

  // 3. Max 3 active bookings block (4th active booking rejected)
  const activeLearnerBookings = getActiveLearnerBookings(state.bookings, learnerId);
  if (activeLearnerBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Active booking limit reached (${MAX_ACTIVE_BOOKINGS}/${MAX_ACTIVE_BOOKINGS}). Complete or cancel an existing session before booking another.`,
    };
  }

  // 4. Overlapping interval check (back-to-back sessions where endA === startB remain valid)
  const overlapping = activeLearnerBookings.find((existing) =>
    intervalsOverlap(existing.startTime, existing.duration, slot.startTime, offer.duration)
  );
  if (overlapping) {
    return {
      ok: false,
      error: `Overlaps with your active booking ${overlapping.id} (${overlapping.offerTitle}).`,
    };
  }

  // 5. Insufficient credits block
  const balance = deriveMemberBalance(state.ledger, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Insufficient credits: need ${offer.cost}, available balance is ${balance}.`,
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const bookingId = nextSequentialId('BK', state.bookings);
  const ledgerId = nextSequentialId('LD', state.ledger);

  const newBooking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    offerTitle: offer.title,
    startTime: slot.startTime,
    duration: offer.duration,
    cost: offer.cost,
    status: BOOKING_STATUS.BOOKED,
    createdAt: nowIso,
    completedAt: null,
    cancelledAt: null,
    refundAmount: 0,
    retainedAmount: 0,
  };

  const newLedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: LEDGER_TYPES.BOOKING,
    amount: -offer.cost,
    bookingId,
    offerId: offer.id,
    description: `Booked ${offer.title} (held in escrow)`,
    createdAt: nowIso,
  };

  return {
    ok: true,
    booking: newBooking,
    state: {
      ...state,
      bookings: [newBooking, ...state.bookings],
      ledger: [newLedgerEntry, ...state.ledger],
    },
  };
}

/**
 * Preview refund amount before confirmation dialog.
 */
export function computeCancellationRefund(booking, nowMs = Date.now()) {
  const startMs = toMs(booking.startTime);
  const msUntilStart = startMs - nowMs;
  const isFullRefund = msUntilStart >= CANCELLATION_FULL_REFUND_MS;
  const refundAmount = isFullRefund ? booking.cost : Math.floor(booking.cost / 2);
  const retainedAmount = booking.cost - refundAmount;
  return {
    isFullRefund,
    refundAmount,
    retainedAmount,
    msUntilStart,
  };
}

/**
 * Atomic cancellation transition: only Booked -> Cancelled.
 * Releases the slot and records a ledger refund entry (including 0 refunds).
 */
export function cancelBooking(state, { bookingId, actorId }, nowMs = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the booking learner can cancel this session.' };
  }
  if (booking.status !== BOOKING_STATUS.BOOKED) {
    return { ok: false, error: `Cannot cancel a ${booking.status.toLowerCase()} session.` };
  }

  // Guard against duplicate refund entry in ledger
  const existingRefund = state.ledger.some(
    (entry) => entry.bookingId === bookingId && entry.type === LEDGER_TYPES.REFUND
  );
  if (existingRefund) {
    return { ok: false, error: 'Refund has already been processed for this booking.' };
  }

  const { isFullRefund, refundAmount, retainedAmount } = computeCancellationRefund(booking, nowMs);
  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = nextSequentialId('LD', state.ledger);

  const updatedBooking = {
    ...booking,
    status: BOOKING_STATUS.CANCELLED,
    cancelledAt: nowIso,
    refundAmount,
    retainedAmount,
  };

  const refundReason = isFullRefund
    ? 'Full cancellation refund (≥2h before start)'
    : `Late cancellation refund (<2h before start; ${retainedAmount} credit${retainedAmount === 1 ? '' : 's'} retained)`;

  const newLedgerEntry = {
    id: ledgerId,
    memberId: booking.learnerId,
    type: LEDGER_TYPES.REFUND,
    amount: refundAmount,
    bookingId: booking.id,
    offerId: booking.offerId,
    description: `${refundReason} · ${booking.offerTitle}`,
    createdAt: nowIso,
  };

  return {
    ok: true,
    booking: updatedBooking,
    refundAmount,
    retainedAmount,
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
      ledger: [newLedgerEntry, ...state.ledger],
    },
  };
}

/**
 * Atomic completion transition: only owning mentor, only Booked -> Completed,
 * and strictly after session startTime. Credits mentor wallet exactly once.
 */
export function completeBooking(state, { bookingId, actorId }, nowMs = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }

  const offer = state.offers.find((o) => o.id === booking.offerId);
  const ownerId = offer ? offer.mentorId : booking.mentorId;

  if (ownerId !== actorId) {
    return { ok: false, error: 'Only the owning mentor can complete this session.' };
  }
  if (booking.status === BOOKING_STATUS.COMPLETED) {
    return { ok: false, error: 'This session has already been completed.' };
  }
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return { ok: false, error: 'Cancelled sessions cannot be completed.' };
  }
  if (booking.status !== BOOKING_STATUS.BOOKED) {
    return { ok: false, error: 'Only booked sessions can be completed.' };
  }

  const startMs = toMs(booking.startTime);
  if (!Number.isFinite(startMs) || nowMs < startMs) {
    return {
      ok: false,
      error: 'Premature completion blocked: session cannot be completed before its scheduled start time.',
    };
  }

  const alreadyCredited = state.ledger.some(
    (entry) => entry.bookingId === bookingId && entry.type === LEDGER_TYPES.EARNING
  );
  if (alreadyCredited) {
    return { ok: false, error: 'Mentor earnings for this session were already credited.' };
  }

  const nowIso = new Date(nowMs).toISOString();
  const ledgerId = nextSequentialId('LD', state.ledger);

  const updatedBooking = {
    ...booking,
    status: BOOKING_STATUS.COMPLETED,
    completedAt: nowIso,
  };

  const earningEntry = {
    id: ledgerId,
    memberId: ownerId,
    type: LEDGER_TYPES.EARNING,
    amount: booking.cost,
    bookingId: booking.id,
    offerId: booking.offerId,
    description: `Completed mentoring: ${booking.offerTitle}`,
    createdAt: nowIso,
  };

  return {
    ok: true,
    booking: updatedBooking,
    state: {
      ...state,
      bookings: state.bookings.map((b) => (b.id === bookingId ? updatedBooking : b)),
      ledger: [earningEntry, ...state.ledger],
    },
  };
}

/**
 * Submit a single integer rating (1-5) for a Completed session.
 */
export function submitRating(state, { bookingId, actorId, score, feedback = '' }, nowMs = Date.now()) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner who attended can rate this session.' };
  }
  if (booking.status !== BOOKING_STATUS.COMPLETED) {
    return { ok: false, error: 'Only completed sessions can be rated.' };
  }

  const alreadyRated = state.ratings.some((r) => r.bookingId === bookingId);
  if (alreadyRated) {
    return { ok: false, error: 'Duplicate rating rejected: you have already rated this session.' };
  }

  const validation = validateRatingInput(score, feedback);
  if (!validation.valid) {
    return { ok: false, error: validation.errors[0] };
  }

  const newRating = {
    id: nextSequentialId('RT', state.ratings),
    bookingId: booking.id,
    offerId: booking.offerId,
    mentorId: booking.mentorId,
    learnerId: actorId,
    score: validation.cleanScore,
    feedback: validation.cleanFeedback,
    createdAt: new Date(nowMs).toISOString(),
  };

  return {
    ok: true,
    rating: newRating,
    state: {
      ...state,
      ratings: [newRating, ...state.ratings],
    },
  };
}

/**
 * Create a new skill offer in Mentor Desk with strict validation.
 */
export function createOffer(state, { mentorId, input }, nowMs = Date.now()) {
  const mentor = state.members.find((m) => m.id === mentorId);
  if (!mentor) {
    return { ok: false, error: 'Selected mentor does not exist.', fieldErrors: {} };
  }

  const mentorOffers = state.offers.filter((o) => o.mentorId === mentorId);
  const validation = validateOfferInput(input, mentorOffers, nowMs);
  if (!validation.valid) {
    return {
      ok: false,
      error: validation.errors[0],
      fieldErrors: validation.fieldErrors,
    };
  }

  // Also guard against identical normalized title across duplicate concurrent submits
  const titleKey = normalizeTitleKey(validation.cleanOffer.title);
  if (mentorOffers.some((o) => normalizeTitleKey(o.title) === titleKey)) {
    return {
      ok: false,
      error: 'You already have an offer with this title.',
      fieldErrors: { title: 'You already have an offer with this title.' },
    };
  }

  const existingAllSlots = state.offers.flatMap((o) => o.slots || []);
  let slotCursor = existingAllSlots;
  const slots = validation.cleanOffer.slotTimestamps.map((ts) => {
    const slotId = nextSequentialId('SL', slotCursor);
    const createdSlot = { id: slotId, startTime: new Date(ts).toISOString() };
    slotCursor = [...slotCursor, createdSlot];
    return createdSlot;
  });

  const newOffer = {
    id: nextSequentialId('OF', state.offers),
    title: validation.cleanOffer.title,
    description: validation.cleanOffer.description,
    mentorId,
    category: validation.cleanOffer.category,
    level: validation.cleanOffer.level,
    duration: validation.cleanOffer.duration,
    cost: validation.cleanOffer.cost,
    createdAt: new Date(nowMs).toISOString(),
    slots,
  };

  return {
    ok: true,
    offer: newOffer,
    state: {
      ...state,
      offers: [newOffer, ...state.offers],
    },
  };
}

export function getMentorIncomingBookings(state, mentorId) {
  const memberMap = new Map(state.members.map((m) => [m.id, m]));
  const mentorOfferIds = new Set(
    state.offers.filter((o) => o.mentorId === mentorId).map((o) => o.id)
  );
  return state.bookings
    .filter((b) => b.mentorId === mentorId || mentorOfferIds.has(b.offerId))
    .map((b) => {
      const learner = memberMap.get(b.learnerId);
      return {
        ...b,
        learnerName: learner?.name || 'Unknown Learner',
        learnerInitials: learner?.initials || '??',
        learnerAccent: learner?.accent || 'sky',
      };
    })
    .sort((a, b) => toMs(a.startTime) - toMs(b.startTime));
}

export function getMemberBookings(state, learnerId) {
  const memberMap = new Map(state.members.map((m) => [m.id, m]));
  const ratingByBooking = new Map(state.ratings.map((r) => [r.bookingId, r]));
  return state.bookings
    .filter((b) => b.learnerId === learnerId)
    .map((b) => {
      const mentor = memberMap.get(b.mentorId);
      return {
        ...b,
        mentorName: mentor?.name || 'Unknown Mentor',
        mentorInitials: mentor?.initials || '??',
        mentorAccent: mentor?.accent || 'emerald',
        rating: ratingByBooking.get(b.id) || null,
      };
    })
    .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

export function getMemberLedger(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => toMs(b.createdAt) - toMs(a.createdAt));
}

/**
 * Recommend bookable offers based on categories the member has booked or completed.
 * Falls back to highest-rated bookable offers if the member has no history yet.
 */
export function getCategoryRecommendations(state, memberId, nowMs = Date.now(), limit = 3) {
  const offerById = new Map(state.offers.map((o) => [o.id, o]));
  const categoryScore = new Map();

  for (const booking of state.bookings) {
    if (booking.learnerId !== memberId || booking.status === BOOKING_STATUS.CANCELLED) continue;
    const offer = offerById.get(booking.offerId);
    if (offer) {
      categoryScore.set(offer.category, (categoryScore.get(offer.category) || 0) + 1);
    }
  }

  const candidates = filterAndSortOffers(
    state.offers,
    state.members,
    state.bookings,
    state.ratings,
    { sortBy: 'rating-desc' },
    nowMs
  ).filter((offer) => offer.mentorId !== memberId && !offer.isFullyBooked);

  candidates.sort((a, b) => {
    const affinityA = categoryScore.get(a.category) || 0;
    const affinityB = categoryScore.get(b.category) || 0;
    if (affinityA !== affinityB) return affinityB - affinityA;
    const ratingA = a.ratingAverage ?? 0;
    const ratingB = b.ratingAverage ?? 0;
    if (ratingA !== ratingB) return ratingB - ratingA;
    return a.cost - b.cost;
  });

  return candidates.slice(0, limit).map((offer) => ({
    ...offer,
    recommendationReason:
      (categoryScore.get(offer.category) || 0) > 0
        ? `Matches your ${offer.category} interest`
        : 'Top peer pick',
  }));
}

/**
 * Aggregate mentor performance strictly from ledger EARNING entries, bookings, and ratings.
 */
export function getMentorLeaderboard(state) {
  return state.members
    .map((member) => {
      const mentorOffers = state.offers.filter((o) => o.mentorId === member.id);
      const completedTaught = state.bookings.filter(
        (b) => b.mentorId === member.id && b.status === BOOKING_STATUS.COMPLETED
      ).length;
      const creditsEarned = state.ledger
        .filter((e) => e.memberId === member.id && e.type === LEDGER_TYPES.EARNING)
        .reduce((sum, e) => sum + e.amount, 0);
      const mentorRatings = state.ratings.filter((r) => r.mentorId === member.id);
      const avgRating =
        mentorRatings.length > 0
          ? Number(
              (
                mentorRatings.reduce((sum, r) => sum + r.score, 0) / mentorRatings.length
              ).toFixed(2)
            )
          : null;

      return {
        ...member,
        offerCount: mentorOffers.length,
        completedTaught,
        creditsEarned,
        ratingCount: mentorRatings.length,
        avgRating,
      };
    })
    .sort(
      (a, b) =>
        b.creditsEarned - a.creditsEarned ||
        b.completedTaught - a.completedTaught ||
        (b.avgRating ?? 0) - (a.avgRating ?? 0)
    );
}
