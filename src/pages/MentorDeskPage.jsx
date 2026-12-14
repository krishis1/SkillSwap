import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coins,
  GraduationCap,
  Layers,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import {
  BOOKING_STATUS,
  CATEGORIES,
  DURATIONS,
  LEDGER_TYPES,
  LEVELS,
  MAX_COST,
  MAX_OFFER_HORIZON_MS,
  MIN_COST,
  VALIDATION_LIMITS,
} from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { getOfferAvailableSlots, getOfferRatingStats } from '../services/skillSwapService.js';
import { getAvatarGradient } from '../utils/categoryTheme.js';
import {
  combineLocalDateAndTime,
  formatCountdown,
  formatTimeRange,
  toLocalDateInputValue,
  toLocalTimeInputValue,
  toMs,
} from '../utils/dateUtils.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { BookingStatusBadge, CategoryBadge, LevelBadge } from '../components/StatusBadge.jsx';

export default function MentorDeskPage() {
  const {
    state,
    nowMs,
    selectedMember,
    incomingMentorBookings,
    createOffer,
    completeBooking,
  } = useSkillSwap();

  const [defaultTomorrowMs] = useState(() => {
    const d = new Date(Date.now());
    d.setDate(d.getDate() + 1);
    d.setHours(11, 0, 0, 0);
    return d.getTime();
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState(30);
  const [cost, setCost] = useState('2');
  const [slotDate, setSlotDate] = useState(() => toLocalDateInputValue(defaultTomorrowMs));
  const [slotTime, setSlotTime] = useState(() => toLocalTimeInputValue(defaultTomorrowMs));
  const [slots, setSlots] = useState([]);
  const [slotInputError, setSlotInputError] = useState('');
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [completeTarget, setCompleteTarget] = useState(null);
  const [deskError, setDeskError] = useState('');

  useEffect(() => {
    setFormError('');
    setFieldErrors({});
    setSlotInputError('');
    setCompleteTarget(null);
    setDeskError('');
  }, [selectedMember.id]);

  const myPublishedOffers = useMemo(
    () =>
      state.offers
        .filter((o) => o.mentorId === selectedMember.id)
        .map((offer) => {
          const openSlots = getOfferAvailableSlots(offer, state.bookings, nowMs);
          const rating = getOfferRatingStats(offer.id, state.ratings);
          return { ...offer, openSlotCount: openSlots.length, rating };
        }),
    [state.offers, state.bookings, state.ratings, selectedMember.id, nowMs]
  );

  // Real mentor statistics computed strictly from bookings, ledger, and ratings
  const mentorStats = useMemo(() => {
    const completedTaught = state.bookings.filter(
      (b) => b.mentorId === selectedMember.id && b.status === BOOKING_STATUS.COMPLETED
    ).length;
    const creditsEarned = state.ledger
      .filter((e) => e.memberId === selectedMember.id && e.type === LEDGER_TYPES.EARNING)
      .reduce((sum, e) => sum + e.amount, 0);
    const mentorRatings = state.ratings.filter((r) => r.mentorId === selectedMember.id);
    const avgRating =
      mentorRatings.length > 0
        ? (mentorRatings.reduce((sum, r) => sum + r.score, 0) / mentorRatings.length).toFixed(1)
        : '—';
    return {
      completedTaught,
      creditsEarned,
      avgRating,
      ratingCount: mentorRatings.length,
    };
  }, [state.bookings, state.ledger, state.ratings, selectedMember.id]);

  const addSlotTimestamp = (ms) => {
    setSlotInputError('');
    const currentNow = Date.now();
    if (!Number.isFinite(ms)) {
      setSlotInputError('Enter a valid date and time.');
      return;
    }
    if (ms <= currentNow) {
      setSlotInputError('Slot time must be strictly in the future.');
      return;
    }
    if (ms > currentNow + MAX_OFFER_HORIZON_MS) {
      setSlotInputError('Slot time must be within the next 7 days.');
      return;
    }
    const iso = new Date(ms).toISOString();
    if (slots.some((s) => toMs(s) === ms)) {
      setSlotInputError('This slot time is already added.');
      return;
    }
    setSlots((prev) => [...prev, iso].sort((a, b) => toMs(a) - toMs(b)));
  };

  const handleAddSlotFromInputs = () => {
    const ms = combineLocalDateAndTime(slotDate, slotTime);
    addSlotTimestamp(ms);
  };

  const handleAddPreset = (hoursFromNow) => {
    const target = new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);
    target.setSeconds(0, 0);
    addSlotTimestamp(target.getTime());
  };

  const handleCreateOffer = (e) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    const result = createOffer({
      title,
      description,
      category,
      level,
      duration,
      cost,
      slots: slots.map((s) => ({ startTime: s })),
    });

    if (!result.ok) {
      setFormError(result.error);
      setFieldErrors(result.fieldErrors || {});
      return;
    }

    setTitle('');
    setDescription('');
    setCost('2');
    setSlots([]);
    setSlotInputError('');
  };

  const handleAttemptComplete = (booking) => {
    setDeskError('');
    const currentNow = Date.now();
    const startMs = toMs(booking.startTime);
    if (booking.status !== BOOKING_STATUS.BOOKED || currentNow < startMs) {
      const res = completeBooking(booking.id);
      if (!res.ok) {
        setDeskError(res.error);
      }
      return;
    }
    setCompleteTarget(booking);
  };

  return (
    <div className="space-y-6 animate-subtle-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
          Mentor Desk
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Publish validated skill offers for {selectedMember.name} and complete incoming sessions after their start time.
        </p>
      </div>

      {/* Real Mentor KPIs */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Sessions Taught</span>
            <Award className="h-4 w-4 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
            {mentorStats.completedTaught}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Mentor Earnings</span>
            <Coins className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono-code text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +{mentorStats.creditsEarned} cr
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Average Rating</span>
            <Star className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
            {mentorStats.avgRating}
            <span className="ml-1 font-sans text-xs font-normal text-zinc-400">
              ({mentorStats.ratingCount})
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span>Published Offers</span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
          </div>
          <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
            {myPublishedOffers.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Offer Creation Form */}
        <section
          aria-labelledby="create-offer-heading"
          className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs xl:col-span-5 dark:border-zinc-800 dark:bg-[#18181B]"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/30">
              <CalendarPlus className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="create-offer-heading" className="text-base font-bold text-zinc-950 dark:text-white">
                Create Skill Offer
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Slots must fall within the next 7 days
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateOffer} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="offer-title"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Offer Title *
              </label>
              <input
                id="offer-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. GraphQL Schema Design Review"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500 dark:focus:ring-violet-500/20"
              />
              {fieldErrors.title && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Category *
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Level *
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                {fieldErrors.level && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {fieldErrors.level}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="offer-duration"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Duration *
                </label>
                <select
                  id="offer-duration"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d} minutes
                    </option>
                  ))}
                </select>
                {fieldErrors.duration && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {fieldErrors.duration}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="offer-cost"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Cost ({MIN_COST}–{MAX_COST} cr) *
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  step="1"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 font-mono-code text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
                />
                {fieldErrors.cost && (
                  <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {fieldErrors.cost}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="offer-description"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Description ({description.length}/{VALIDATION_LIMITS.DESCRIPTION_MAX})
              </label>
              <textarea
                id="offer-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What will peers walk away with?"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
              />
              {fieldErrors.description && (
                <p role="alert" className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.description}
                </p>
              )}
            </div>

            {/* Interactive Time-Slot Picker */}
            <div className="rounded-2xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/70">
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Interactive Time-Slot Picker (Next 7 Days) *
              </p>

              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label htmlFor="slot-date" className="sr-only">
                    Slot date
                  </label>
                  <input
                    id="slot-date"
                    type="date"
                    value={slotDate}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="slot-time" className="sr-only">
                    Slot start time
                  </label>
                  <input
                    id="slot-time"
                    type="time"
                    value={slotTime}
                    onChange={(e) => setSlotTime(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-950 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleAddSlotFromInputs}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-600 active:scale-95 dark:bg-violet-600 dark:hover:bg-violet-500"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add
                  </button>
                </div>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddPreset(3)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-100 active:scale-95 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  +3 hours
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPreset(24)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-100 active:scale-95 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  +1 day
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPreset(48)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition hover:bg-zinc-100 active:scale-95 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  +2 days
                </button>
              </div>

              {slotInputError && (
                <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                  {slotInputError}
                </p>
              )}

              {slots.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {slots.map((iso) => (
                    <li
                      key={iso}
                      className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <span className="font-medium text-zinc-900 dark:text-zinc-200">
                        {formatTimeRange(iso, duration)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSlots((prev) => prev.filter((item) => item !== iso))}
                        aria-label={`Remove slot ${formatTimeRange(iso, duration)}`}
                        className="rounded-lg p-1 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {fieldErrors.slots && (
                <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.slots}
                </p>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
            >
              Publish Skill Offer
            </button>
          </form>
        </section>

        {/* Incoming Bookings & Mentor Offers */}
        <div className="space-y-6 xl:col-span-7">
          <section
            aria-labelledby="incoming-bookings-heading"
            className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#18181B]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-violet-500/15 dark:text-violet-400 dark:ring-violet-500/30">
                <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="incoming-bookings-heading" className="text-base font-bold text-zinc-950 dark:text-white">
                  Incoming Bookings (Sorted by Start Time)
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Only the owning mentor may complete Booked sessions after start time.
                </p>
              </div>
            </div>

            {deskError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{deskError}</span>
              </div>
            )}

            {incomingMentorBookings.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={Clock}
                  title="No incoming bookings yet"
                  description="When peers reserve slots on your skill offers, they will appear here sorted chronologically."
                />
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {incomingMentorBookings.map((booking) => {
                  const isBooked = booking.status === BOOKING_STATUS.BOOKED;
                  const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
                  const startMs = toMs(booking.startTime);
                  const canCompleteNow = isBooked && nowMs >= startMs;

                  return (
                    <div
                      key={booking.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-zinc-50/50 p-4 transition hover:border-zinc-300 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono-code text-xs font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
                            {booking.id}
                          </span>
                          <BookingStatusBadge status={booking.status} />
                          <span className="font-mono-code text-xs font-bold text-emerald-600 dark:text-emerald-400">
                            {booking.cost} cr
                          </span>
                        </div>
                        <p className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                          {booking.offerTitle}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br text-[9px] font-bold ${getAvatarGradient(
                                booking.learnerAccent
                              )}`}
                            >
                              {booking.learnerInitials}
                            </span>
                            Learner:{' '}
                            <strong className="text-zinc-900 dark:text-zinc-200">
                              {booking.learnerName}
                            </strong>
                          </span>
                          <span>
                            {formatTimeRange(booking.startTime, booking.duration)} (
                            {formatCountdown(booking.startTime, nowMs)})
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isBooked && (
                          <button
                            type="button"
                            onClick={() => handleAttemptComplete(booking)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98] ${
                              canCompleteNow
                                ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                                : 'border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {canCompleteNow
                              ? `Complete & Claim +${booking.cost} cr`
                              : 'Complete (Not Started)'}
                          </button>
                        )}
                        {isCompleted && (
                          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 font-mono-code text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            Credited +{booking.cost} cr
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section
            aria-labelledby="my-offers-heading"
            className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-[#18181B]"
          >
            <h2 id="my-offers-heading" className="text-base font-bold text-zinc-950 dark:text-white">
              Your Published Offers ({myPublishedOffers.length})
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {myPublishedOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex flex-wrap gap-1">
                      <CategoryBadge category={offer.category} />
                      <LevelBadge level={offer.level} />
                    </div>
                    <span className="font-mono-code font-bold text-zinc-900 dark:text-zinc-100">
                      {offer.cost} cr
                    </span>
                  </div>
                  <p className="mt-2 font-bold text-zinc-950 dark:text-zinc-100">{offer.title}</p>
                  <p className="mt-1 text-zinc-500 dark:text-zinc-400">
                    {offer.duration}m · {offer.openSlotCount} open{' '}
                    {offer.openSlotCount === 1 ? 'slot' : 'slots'} ·{' '}
                    {offer.rating.count > 0
                      ? `${offer.rating.average.toFixed(1)}★ (${offer.rating.count})`
                      : 'No ratings'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(completeTarget)}
        title={`Complete session ${completeTarget?.id || ''}?`}
        description={
          completeTarget
            ? `Confirm that "${completeTarget.offerTitle}" with ${completeTarget.learnerName} has taken place. Escrow will transfer +${completeTarget.cost} credits to your wallet.`
            : ''
        }
        confirmLabel={`Complete & Claim +${completeTarget?.cost || 0} cr`}
        variant="emerald"
        onConfirm={() => {
          if (completeTarget) {
            const res = completeBooking(completeTarget.id);
            if (!res.ok) setDeskError(res.error);
          }
          setCompleteTarget(null);
        }}
        onClose={() => setCompleteTarget(null)}
      />
    </div>
  );
}
