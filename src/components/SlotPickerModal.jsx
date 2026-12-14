import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  ShieldCheck,
  X,
} from 'lucide-react';
import { MAX_ACTIVE_BOOKINGS } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { isSlotOccupied } from '../services/skillSwapService.js';
import { formatRelativeTime, formatTimeRange, intervalsOverlap, toMs } from '../utils/dateUtils.js';
import { CategoryBadge, LevelBadge } from './StatusBadge.jsx';

export default function SlotPickerModal({ offer, onClose, onNavigateToSessions }) {
  const {
    state,
    nowMs,
    selectedMember,
    selectedBalance,
    activeBookings,
    bookSession,
  } = useSkillSwap();

  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset modal selection cleanly whenever offer or selected member changes to prevent stale selections
  useEffect(() => {
    setSelectedSlotId('');
    setErrorMsg('');
    setConfirmedBooking(null);
    setIsSubmitting(false);
  }, [offer?.id, selectedMember.id]);

  useEffect(() => {
    if (!offer) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [offer, onClose]);

  const liveOffer = useMemo(
    () => (offer ? state.offers.find((o) => o.id === offer.id) || null : null),
    [offer, state.offers]
  );

  const slotRows = useMemo(() => {
    if (!liveOffer) return [];
    return [...liveOffer.slots]
      .sort((a, b) => toMs(a.startTime) - toMs(b.startTime))
      .map((slot) => {
        const startMs = toMs(slot.startTime);
        const isPast = !Number.isFinite(startMs) || startMs <= nowMs;
        const occupied = isSlotOccupied(state.bookings, slot.id);
        const overlappingBooking = activeBookings.find((b) =>
          intervalsOverlap(b.startTime, b.duration, slot.startTime, liveOffer.duration)
        );
        return {
          ...slot,
          isPast,
          occupied,
          isAvailable: !isPast && !occupied,
          overlappingBooking,
        };
      });
  }, [liveOffer, state.bookings, activeBookings, nowMs]);

  const futureAvailableSlots = useMemo(
    () => slotRows.filter((s) => s.isAvailable),
    [slotRows]
  );

  useEffect(() => {
    if (!confirmedBooking && futureAvailableSlots.length > 0 && !selectedSlotId) {
      setSelectedSlotId(futureAvailableSlots[0].id);
    }
  }, [futureAvailableSlots, selectedSlotId, confirmedBooking]);

  if (!offer || !liveOffer) return null;

  const isOwnOffer = liveOffer.mentorId === selectedMember.id;
  const insufficientCredits = selectedBalance < liveOffer.cost;
  const maxActiveReached = activeBookings.length >= MAX_ACTIVE_BOOKINGS;

  const handleConfirmBooking = () => {
    if (isSubmitting || confirmedBooking) return;
    setErrorMsg('');
    if (!selectedSlotId) {
      setErrorMsg('Please select an available time slot first.');
      return;
    }
    setIsSubmitting(true);
    const result = bookSession({ offerId: liveOffer.id, slotId: selectedSlotId });
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setConfirmedBooking(result.booking);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="slot-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xl animate-modal-in dark:border-zinc-800 dark:bg-[#18181B]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <CategoryBadge category={liveOffer.category} />
              <LevelBadge level={liveOffer.level} />
            </div>
            <h2 id="slot-picker-title" className="mt-2.5 text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {confirmedBooking ? 'Booking Confirmed' : liveOffer.title}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Mentor: <span className="font-semibold text-zinc-800 dark:text-zinc-200">{offer.mentorName}</span> · {liveOffer.duration} min · {liveOffer.cost} credit{liveOffer.cost === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking modal"
            className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {confirmedBooking ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-sm font-bold">Session reserved &amp; credits held in escrow</span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-zinc-500 dark:text-zinc-400">Booking ID</dt>
                  <dd className="mt-0.5 font-mono-code text-sm font-bold text-zinc-950 dark:text-white">
                    {confirmedBooking.id}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500 dark:text-zinc-400">Escrow Debit</dt>
                  <dd className="mt-0.5 font-mono-code text-sm font-bold text-rose-600 dark:text-rose-400">
                    -{confirmedBooking.cost} credits
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">Scheduled Time</dt>
                  <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-100">
                    {formatTimeRange(confirmedBooking.startTime, confirmedBooking.duration)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-zinc-500 dark:text-zinc-400">Updated Live Balance</dt>
                  <dd className="mt-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    {selectedBalance} credits remaining
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Back to Marketplace
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToSessions();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-600 active:scale-[0.98] dark:bg-violet-600 dark:hover:bg-violet-500"
              >
                View My Sessions
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900/80">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Coins className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">Your Balance</p>
                  <p className={`font-mono-code font-bold ${insufficientCredits ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-950 dark:text-zinc-100'}`}>
                    {selectedBalance} credits
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:bg-violet-500/15 dark:text-violet-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-zinc-500 dark:text-zinc-400">Active Cap</p>
                  <p className={`font-mono-code font-bold ${maxActiveReached ? 'text-amber-600 dark:text-amber-400' : 'text-zinc-950 dark:text-zinc-100'}`}>
                    {activeBookings.length} / {MAX_ACTIVE_BOOKINGS} used
                  </p>
                </div>
              </div>
            </div>

            {(isOwnOffer || insufficientCredits || maxActiveReached) && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                {isOwnOffer
                  ? 'You own this offer — self-booking is blocked.'
                  : maxActiveReached
                    ? `You already have ${MAX_ACTIVE_BOOKINGS} active booked sessions. Trying to book a 4th will be rejected.`
                    : `This offer costs ${liveOffer.cost} credits, but you only have ${selectedBalance} credits available.`}
              </div>
            )}

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                Interactive Slot Selector (Next 7 Days)
              </p>

              {slotRows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-500 dark:border-zinc-700">
                  No slots configured for this offer.
                </p>
              ) : (
                <div className="space-y-2" role="radiogroup" aria-label="Select a time slot">
                  {slotRows.map((slot) => {
                    const checked = selectedSlotId === slot.id;
                    return (
                      <label
                        key={slot.id}
                        className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-xs transition-all ${
                          !slot.isAvailable
                            ? 'cursor-not-allowed border-zinc-200 bg-zinc-50/70 opacity-60 dark:border-zinc-800 dark:bg-zinc-900/50'
                            : checked
                              ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20 dark:border-violet-500 dark:bg-violet-500/15 dark:ring-violet-500/25'
                              : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="radio"
                            name="slotId"
                            value={slot.id}
                            checked={checked}
                            onChange={() => {
                              setSelectedSlotId(slot.id);
                              setErrorMsg('');
                            }}
                            disabled={!slot.isAvailable}
                            className="h-4 w-4 accent-indigo-600 dark:accent-violet-500"
                          />
                          <div>
                            <p className="font-semibold text-zinc-950 dark:text-zinc-100">
                              {formatTimeRange(slot.startTime, liveOffer.duration)}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" aria-hidden="true" />
                                {formatRelativeTime(slot.startTime, nowMs)}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {liveOffer.duration}m
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          {slot.occupied ? (
                            <span className="rounded-md bg-zinc-200 px-2 py-0.5 text-[11px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                              Occupied
                            </span>
                          ) : slot.isPast ? (
                            <span className="rounded-md bg-zinc-200 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                              Past
                            </span>
                          ) : slot.overlappingBooking ? (
                            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                              Overlaps {slot.overlappingBooking.id}
                            </span>
                          ) : (
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                              Open
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Credits move to escrow immediately upon booking. Free 100% cancellation if cancelled ≥2 hours before start; 50% floored otherwise.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting || futureAvailableSlots.length === 0 || isOwnOffer}
                onClick={handleConfirmBooking}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Booking...' : `Confirm Booking (${liveOffer.cost} cr)`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
