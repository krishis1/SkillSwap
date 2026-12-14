import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOKING_STATUS, CANCELLATION_FULL_REFUND_MS, LEDGER_TYPES } from '../src/data/constants.js';
import { createSeedState } from '../src/data/seedData.js';
import {
  bookSession,
  cancelBooking,
  completeBooking,
  createOffer,
  deriveCreditConservation,
  deriveMemberBalance,
  filterAndSortOffers,
  getCategoryRecommendations,
  getMentorLeaderboard,
  getOfferAvailableSlots,
  getOfferRatingStats,
  submitRating,
} from '../src/services/skillSwapService.js';
import { buildLedgerCsv } from '../src/utils/formatUtils.js';
import { loadOrInitializeState, resetDemoState, saveState } from '../src/services/storageService.js';

const BASE_NOW = Date.parse('2026-12-14T09:00:00.000Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
}

test('Seeded state satisfies credit conservation and initial balances', () => {
  const state = createSeedState(BASE_NOW);
  assert.equal(state.members.length, 5);
  assert.ok(state.offers.length >= 12);
  assert.equal(deriveMemberBalance(state.ledger, 'mem_1'), 10);
  assert.equal(deriveMemberBalance(state.ledger, 'mem_2'), 4);
  assert.equal(deriveMemberBalance(state.ledger, 'mem_3'), 9);
  assert.equal(deriveMemberBalance(state.ledger, 'mem_4'), 3);
  assert.equal(deriveMemberBalance(state.ledger, 'mem_5'), 6);

  const audit = deriveCreditConservation(state);
  assert.equal(audit.expectedTotal, 50);
  assert.equal(audit.accountedTotal, 50);
  assert.equal(audit.isConserved, true);
});

test('10 - 3 = 7 booking debit, escrow hold, unique booking ID and ledger entry', () => {
  const state = createSeedState(BASE_NOW);
  // OF-1008 costs 3 credits and has future slots (SL-1027)
  const res = bookSession(state, { learnerId: 'mem_1', offerId: 'OF-1008', slotId: 'SL-1027' }, BASE_NOW);
  assert.equal(res.ok, true);
  assert.match(res.booking.id, /^BK-\d+$/);
  assert.equal(deriveMemberBalance(res.state.ledger, 'mem_1'), 7);

  const ledgerEntry = res.state.ledger.find((e) => e.bookingId === res.booking.id);
  assert.equal(ledgerEntry.amount, -3);
  assert.equal(ledgerEntry.type, LEDGER_TYPES.BOOKING);

  const audit = deriveCreditConservation(res.state, 'mem_1');
  assert.equal(audit.isConserved, true);
  assert.equal(audit.memberOutgoingEscrow, 3);
});

test('All five booking blocks + back-to-back sessions valid', () => {
  const state = createSeedState(BASE_NOW);

  // 1. Insufficient credits: Priya (4 cr) tries 5-cr offer OF-1007
  const lowCredits = bookSession(
    state,
    { learnerId: 'mem_2', offerId: 'OF-1007', slotId: 'SL-1023' },
    BASE_NOW
  );
  assert.equal(lowCredits.ok, false);
  assert.match(lowCredits.error, /Insufficient credits/i);

  // 2a. Occupied slot: SL-1001 (on OF-1001 by Aarav) is booked by Vikram (BK-1008); Rohan tries to book it
  const occupied = bookSession(
    state,
    { learnerId: 'mem_3', offerId: 'OF-1001', slotId: 'SL-1001' },
    BASE_NOW
  );
  assert.equal(occupied.ok, false);
  assert.match(occupied.error, /occupied/i);

  // 2b. Past slot: SL-1005 is at -45m; Aarav tries booking Rohan's past slot SL-1026
  const past = bookSession(
    state,
    { learnerId: 'mem_1', offerId: 'OF-1008', slotId: 'SL-1026' },
    BASE_NOW
  );
  assert.equal(past.ok, false);
  assert.match(past.error, /past/i);

  // 3. Fourth active booking: Vikram (mem_5) already has 3 active bookings and 6 credits
  const fourth = bookSession(
    state,
    { learnerId: 'mem_5', offerId: 'OF-1003', slotId: 'SL-1010' },
    BASE_NOW
  );
  assert.equal(fourth.ok, false);
  assert.match(fourth.error, /limit reached/i);

  // 4. Overlapping interval vs valid back-to-back:
  // Aarav (mem_1) books OF-1008 SL-1027 (tomorrow 10:00 - 10:30)
  const b1 = bookSession(state, { learnerId: 'mem_1', offerId: 'OF-1008', slotId: 'SL-1027' }, BASE_NOW);
  assert.equal(b1.ok, true);

  // Overlap: OF-1006 SL-1021 (tomorrow 10:15 - 10:45) overlaps 10:00 - 10:30 -> rejected
  const overlap = bookSession(
    b1.state,
    { learnerId: 'mem_1', offerId: 'OF-1006', slotId: 'SL-1021' },
    BASE_NOW
  );
  assert.equal(overlap.ok, false);
  assert.match(overlap.error, /Overlaps/i);

  // Back-to-back: OF-1006 SL-1020 (tomorrow 10:30 - 11:00) starts exactly when 10:00-10:30 ends -> valid!
  const backToBack = bookSession(
    b1.state,
    { learnerId: 'mem_1', offerId: 'OF-1006', slotId: 'SL-1020' },
    BASE_NOW
  );
  assert.equal(backToBack.ok, true);

  // 5. Self-booking: Aarav tries to book his own offer OF-1003
  const selfBook = bookSession(
    state,
    { learnerId: 'mem_1', offerId: 'OF-1003', slotId: 'SL-1009' },
    BASE_NOW
  );
  assert.equal(selfBook.ok, false);
  assert.match(selfBook.error, /Self-booking/i);
});

test('Cancellation policies: exact 2h full refund, 2h-1ms half floored, cost-3 -> 1, cost-1 -> 0, slot release', () => {
  const state = createSeedState(BASE_NOW);

  // Exact two hours boundary on BK-1009 (cost 2, startTime = BASE_NOW + 6h)
  const bk1009 = state.bookings.find((b) => b.id === 'BK-1009');
  const bkStart = Date.parse(bk1009.startTime);
  const exactTwoHoursNow = bkStart - CANCELLATION_FULL_REFUND_MS;

  const exactRes = cancelBooking(state, { bookingId: 'BK-1009', actorId: 'mem_3' }, exactTwoHoursNow);
  assert.equal(exactRes.ok, true);
  assert.equal(exactRes.refundAmount, 2);
  assert.equal(exactRes.retainedAmount, 0);
  assert.equal(deriveMemberBalance(exactRes.state.ledger, 'mem_3'), 11); // 9 + 2

  // Slot SL-1034 released back to offer OF-1010!
  const offer1010 = exactRes.state.offers.find((o) => o.id === 'OF-1010');
  const openSlots = getOfferAvailableSlots(offer1010, exactRes.state.bookings, exactTwoHoursNow);
  assert.ok(openSlots.some((s) => s.id === 'SL-1034'));

  // 1ms below 2h boundary -> late half floored
  const oneMsLate = cancelBooking(
    state,
    { bookingId: 'BK-1009', actorId: 'mem_3' },
    exactTwoHoursNow + 1
  );
  assert.equal(oneMsLate.ok, true);
  assert.equal(oneMsLate.refundAmount, 1);
  assert.equal(oneMsLate.retainedAmount, 1);

  // Late cost-3 refund = 1 (BK-1007, Priya mem_2, +75m)
  const lateCost3 = cancelBooking(state, { bookingId: 'BK-1007', actorId: 'mem_2' }, BASE_NOW);
  assert.equal(lateCost3.ok, true);
  assert.equal(lateCost3.refundAmount, 1);
  assert.equal(lateCost3.retainedAmount, 2);
  assert.equal(deriveMemberBalance(lateCost3.state.ledger, 'mem_2'), 5); // 4 + 1

  // Late cost-1 refund = 0 (BK-1006, Priya mem_2, +30m), ledger still records +0 entry!
  const lateCost1 = cancelBooking(
    lateCost3.state,
    { bookingId: 'BK-1006', actorId: 'mem_2' },
    BASE_NOW
  );
  assert.equal(lateCost1.ok, true);
  assert.equal(lateCost1.refundAmount, 0);
  assert.equal(lateCost1.retainedAmount, 1);
  assert.equal(deriveMemberBalance(lateCost1.state.ledger, 'mem_2'), 5); // 5 + 0
  const zeroLedger = lateCost1.state.ledger.find(
    (e) => e.bookingId === 'BK-1006' && e.type === LEDGER_TYPES.REFUND
  );
  assert.ok(zeroLedger);
  assert.equal(zeroLedger.amount, 0);

  // Cannot cancel an already Cancelled booking
  const doubleCancel = cancelBooking(
    lateCost1.state,
    { bookingId: 'BK-1006', actorId: 'mem_2' },
    BASE_NOW
  );
  assert.equal(doubleCancel.ok, false);
  assert.equal(deriveCreditConservation(lateCost1.state).isConserved, true);
});

test('Mentor Desk completion: premature, repeated, cancelled, and non-owner blocked; earnings credited once', () => {
  const state = createSeedState(BASE_NOW);

  // Premature completion blocked (BK-1008 starts +4h)
  const premature = completeBooking(state, { bookingId: 'BK-1008', actorId: 'mem_1' }, BASE_NOW);
  assert.equal(premature.ok, false);
  assert.match(premature.error, /Premature completion blocked/i);

  // Non-owning mentor blocked (BK-1005 belongs to Aarav mem_1, Priya mem_2 tries)
  const nonOwner = completeBooking(state, { bookingId: 'BK-1005', actorId: 'mem_2' }, BASE_NOW);
  assert.equal(nonOwner.ok, false);
  assert.match(nonOwner.error, /owning mentor/i);

  // Cancelled completion blocked (BK-1003 belongs to Vikram mem_5)
  const cancelledComp = completeBooking(state, { bookingId: 'BK-1003', actorId: 'mem_5' }, BASE_NOW);
  assert.equal(cancelledComp.ok, false);
  assert.match(cancelledComp.error, /Cancelled/i);

  // Valid completion: Aarav completes BK-1005 (-45m, cost 3) -> 10 + 3 = 13
  const validComp = completeBooking(state, { bookingId: 'BK-1005', actorId: 'mem_1' }, BASE_NOW);
  assert.equal(validComp.ok, true);
  assert.equal(validComp.booking.status, BOOKING_STATUS.COMPLETED);
  assert.equal(deriveMemberBalance(validComp.state.ledger, 'mem_1'), 13);
  assert.equal(deriveCreditConservation(validComp.state).isConserved, true);

  // Repeated completion blocked
  const repeatComp = completeBooking(
    validComp.state,
    { bookingId: 'BK-1005', actorId: 'mem_1' },
    BASE_NOW
  );
  assert.equal(repeatComp.ok, false);
  assert.match(repeatComp.error, /already been completed/i);
  assert.equal(deriveMemberBalance(validComp.state.ledger, 'mem_1'), 13);
});

test('Ratings: single integer 1-5 rating allowed per completed session, duplicates & invalid scores rejected', () => {
  const state = createSeedState(BASE_NOW);

  // Invalid scores rejected
  const floatScore = submitRating(
    state,
    { bookingId: 'BK-1004', actorId: 'mem_3', score: 4.5 },
    BASE_NOW
  );
  assert.equal(floatScore.ok, false);

  const outOfRange = submitRating(
    state,
    { bookingId: 'BK-1004', actorId: 'mem_3', score: 6 },
    BASE_NOW
  );
  assert.equal(outOfRange.ok, false);

  // Valid rating on unrated completed session BK-1004 (offer OF-1005)
  const rated = submitRating(
    state,
    { bookingId: 'BK-1004', actorId: 'mem_3', score: 5, feedback: 'Super helpful!' },
    BASE_NOW
  );
  assert.equal(rated.ok, true);
  assert.equal(getOfferRatingStats('OF-1005', rated.state.ratings).average, 5);
  assert.equal(getOfferRatingStats('OF-1005', rated.state.ratings).count, 1);

  // Duplicate rating rejected
  const dup = submitRating(
    rated.state,
    { bookingId: 'BK-1004', actorId: 'mem_3', score: 3 },
    BASE_NOW
  );
  assert.equal(dup.ok, false);
  assert.match(dup.error, /Duplicate rating rejected/i);
});

test('Create Offer validation rejects empty, whitespace, invalid numbers, oversized, bad dates, and duplicate offers', () => {
  const state = createSeedState(BASE_NOW);
  const validSlot = new Date(BASE_NOW + 3 * HOUR).toISOString();

  // Whitespace title
  const wsTitle = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: '   ',
        category: 'Engineering',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        slots: [validSlot],
      },
    },
    BASE_NOW
  );
  assert.equal(wsTitle.ok, false);

  // Oversized title
  const bigTitle = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: 'X'.repeat(81),
        category: 'Engineering',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        slots: [validSlot],
      },
    },
    BASE_NOW
  );
  assert.equal(bigTitle.ok, false);

  // Invalid cost & duration
  const badCost = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: 'Valid Offer Title',
        category: 'Engineering',
        level: 'Beginner',
        duration: 45,
        cost: 6,
        slots: [validSlot],
      },
    },
    BASE_NOW
  );
  assert.equal(badCost.ok, false);

  // Slot past / > 7 days
  const pastSlot = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: 'Past Slot Offer',
        category: 'Engineering',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        slots: [new Date(BASE_NOW - 60000).toISOString()],
      },
    },
    BASE_NOW
  );
  assert.equal(pastSlot.ok, false);

  const farSlot = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: 'Far Slot Offer',
        category: 'Engineering',
        level: 'Beginner',
        duration: 30,
        cost: 2,
        slots: [new Date(BASE_NOW + 8 * DAY).toISOString()],
      },
    },
    BASE_NOW
  );
  assert.equal(farSlot.ok, false);

  // Duplicate offer title for same mentor (case-insensitive)
  const dupTitle = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: '  react state & architecture clinic  ',
        category: 'Engineering',
        level: 'Intermediate',
        duration: 60,
        cost: 4,
        slots: [validSlot],
      },
    },
    BASE_NOW
  );
  assert.equal(dupTitle.ok, false);
  assert.match(dupTitle.error, /already have an offer/i);

  // Valid creation succeeds
  const validOffer = createOffer(
    state,
    {
      mentorId: 'mem_1',
      input: {
        title: 'GraphQL API Clinic',
        category: 'Engineering',
        level: 'Intermediate',
        duration: 30,
        cost: 3,
        slots: [validSlot],
      },
    },
    BASE_NOW
  );
  assert.equal(validOffer.ok, true);
  assert.equal(validOffer.offer.slots.length, 1);
});

test('Combined filters, case-insensitive search, sorting, and storage persistence/reset', () => {
  const storage = createMemoryStorage();
  const initialized = loadOrInitializeState(storage, BASE_NOW);
  assert.equal(initialized.members.length, 5);

  // Combined filter: Engineering + Advanced + search by mentor name "vikram"
  const filtered = filterAndSortOffers(
    initialized.offers,
    initialized.members,
    initialized.bookings,
    initialized.ratings,
    { search: 'VIKRAM', category: 'Engineering', level: 'Advanced', sortBy: 'cost-desc' },
    BASE_NOW
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'OF-1013');

  // Persist booking + member switch across reload
  const booked = bookSession(
    initialized,
    { learnerId: 'mem_1', offerId: 'OF-1008', slotId: 'SL-1027' },
    BASE_NOW
  );
  assert.equal(booked.ok, true);
  const switched = { ...booked.state, selectedMemberId: 'mem_2' };
  saveState(switched, storage);

  const reloaded = loadOrInitializeState(storage, BASE_NOW + 60000);
  assert.equal(reloaded.selectedMemberId, 'mem_2');
  assert.equal(deriveMemberBalance(reloaded.ledger, 'mem_1'), 7);

  // Reset restores seed state
  const reset = resetDemoState(storage, BASE_NOW + 120000);
  assert.equal(reset.selectedMemberId, 'mem_1');
  assert.equal(deriveMemberBalance(reset.ledger, 'mem_1'), 10);
});

test('Optional features: CSV ledger formatting, category recommendations, and mentor leaderboard', () => {
  const state = createSeedState(BASE_NOW);

  // CSV export preserves signed amounts and quotes descriptions
  const priyaLedger = state.ledger.filter((e) => e.memberId === 'mem_2');
  const csv = buildLedgerCsv(priyaLedger);
  assert.match(csv, /^Ledger ID,Date ISO,Type,Session Ref,Signed Amount,Description/m);
  assert.match(csv, /,-4,/);
  assert.match(csv, /,\+2,/);

  // Category-based recommendations prioritize Data & AI for Maya (mem_4) who took SQL Query Optimization
  const recs = getCategoryRecommendations(state, 'mem_4', BASE_NOW, 3);
  assert.equal(recs.length, 3);
  assert.ok(recs.every((r) => r.mentorId !== 'mem_4' && !r.isFullyBooked));
  assert.ok(recs.some((r) => r.category === 'Data & AI'));

  // Mentor leaderboard ranks by earnings -> Vikram (+4), Rohan (+3), Priya (+2)
  const board = getMentorLeaderboard(state);
  assert.equal(board[0].id, 'mem_5');
  assert.equal(board[0].creditsEarned, 4);
  assert.equal(board[1].id, 'mem_3');
  assert.equal(board[2].id, 'mem_2');
});
