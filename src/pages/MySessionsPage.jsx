import React, { useMemo, useState } from 'react';
import { BookOpenCheck, CalendarClock, Coins, Star, Timer, XCircle } from 'lucide-react';
import { BOOKING_STATUS, MAX_ACTIVE_BOOKINGS } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { computeCancellationRefund } from '../services/skillSwapService.js';
import { getAvatarGradient } from '../utils/categoryTheme.js';
import { formatCountdown, formatTimeRange } from '../utils/dateUtils.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import RatingModal from '../components/RatingModal.jsx';
import { BookingStatusBadge } from '../components/StatusBadge.jsx';

const TABS = ['All', BOOKING_STATUS.BOOKED, BOOKING_STATUS.COMPLETED, BOOKING_STATUS.CANCELLED];

export default function MySessionsPage({ onNavigateToMarketplace }) {
  const {
    nowMs,
    selectedMember,
    myBookings,
    activeBookings,
    cancelBooking,
    submitRating,
  } = useSkillSwap();

  const [statusFilter, setStatusFilter] = useState('All');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [ratingTarget, setRatingTarget] = useState(null);

  const visibleBookings = useMemo(() => {
    if (statusFilter === 'All') return myBookings;
    return myBookings.filter((b) => b.status === statusFilter);
  }, [myBookings, statusFilter]);

  const cancelPreview = useMemo(() => {
    if (!cancelTarget) return null;
    return computeCancellationRefund(cancelTarget, nowMs);
  }, [cancelTarget, nowMs]);

  return (
    <div className="space-y-6 animate-subtle-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Track {selectedMember.name}&apos;s live countdowns, cancellation windows, and verified session ratings.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B] dark:text-zinc-200">
          <CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          Active Bookings:{' '}
          <span className="font-mono-code font-bold">
            {activeBookings.length} / {MAX_ACTIVE_BOOKINGS}
          </span>
        </div>
      </div>

      {/* Animated Filter Tabs */}
      <div
        className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-zinc-200/80 bg-white p-1.5 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]"
        role="tablist"
        aria-label="Filter sessions by status"
      >
        {TABS.map((tab) => {
          const count =
            tab === 'All'
              ? myBookings.length
              : myBookings.filter((b) => b.status === tab).length;
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.98] ${
                active
                  ? 'bg-zinc-950 text-white shadow-xs dark:bg-violet-600'
                  : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
              }`}
            >
              {tab}{' '}
              <span className={`ml-1 font-mono-code ${active ? 'text-zinc-300 dark:text-violet-200' : 'text-zinc-400'}`}>
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {visibleBookings.length === 0 ? (
        <EmptyState
          icon={BookOpenCheck}
          title={
            statusFilter === 'All'
              ? 'No sessions booked yet'
              : `No ${statusFilter.toLowerCase()} sessions`
          }
          description="Explore the SkillSwap marketplace to reserve a peer mentoring session using your time credits."
          action={
            <button
              type="button"
              onClick={onNavigateToMarketplace}
              className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              Browse Marketplace
            </button>
          }
        />
      ) : (
        <div key={statusFilter} className="relative space-y-3">
          {visibleBookings.map((booking, idx) => {
            const isBooked = booking.status === BOOKING_STATUS.BOOKED;
            const isCompleted = booking.status === BOOKING_STATUS.COMPLETED;
            const isCancelled = booking.status === BOOKING_STATUS.CANCELLED;
            const refundInfo = isBooked ? computeCancellationRefund(booking, nowMs) : null;
            const countdown = isBooked ? formatCountdown(booking.startTime, nowMs) : null;

            return (
              <article
                key={booking.id}
                style={{ animationDelay: `${Math.min(idx * 35, 200)}ms` }}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs transition hover:border-zinc-300 animate-card-in sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-[#18181B] dark:hover:border-zinc-700"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono-code text-xs font-bold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                      {booking.id}
                    </span>
                    <BookingStatusBadge status={booking.status} />
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-mono-code text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <Coins className="h-3 w-3" aria-hidden="true" />
                      {booking.cost} {booking.cost === 1 ? 'credit' : 'credits'}
                    </span>
                    {isBooked && countdown && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200/70 bg-indigo-50/80 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-indigo-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300">
                        <Timer className="h-3 w-3" aria-hidden="true" />
                        {countdown}
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                    {booking.offerTitle}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br text-[9px] font-bold ${getAvatarGradient(
                          booking.mentorAccent
                        )}`}
                      >
                        {booking.mentorInitials}
                      </span>
                      Mentor:{' '}
                      <strong className="font-semibold text-zinc-900 dark:text-zinc-200">
                        {booking.mentorName}
                      </strong>
                    </span>
                    <span>{formatTimeRange(booking.startTime, booking.duration)}</span>
                  </div>

                  {isCancelled && (
                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      Refunded:{' '}
                      <span className="font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                        +{booking.refundAmount} cr
                      </span>{' '}
                      · Non-refunded fee:{' '}
                      <span className="font-mono-code font-semibold text-zinc-800 dark:text-zinc-300">
                        {booking.retainedAmount} cr
                      </span>
                    </p>
                  )}

                  {isCompleted && booking.rating && (
                    <div className="mt-1 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-xs dark:border-amber-500/30 dark:bg-amber-500/10">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-300">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        Rated {booking.rating.score}/5
                      </span>
                      {booking.rating.feedback && (
                        <span className="text-zinc-600 dark:text-zinc-300">
                          “{booking.rating.feedback}”
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {isBooked && (
                    <div className="flex flex-col items-start gap-1 sm:items-end">
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel Session
                      </button>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {refundInfo?.isFullRefund
                          ? `100% refund (+${refundInfo.refundAmount} cr)`
                          : `Late policy: +${refundInfo?.refundAmount ?? 0} cr refund`}
                      </span>
                    </div>
                  )}

                  {isCompleted && !booking.rating && (
                    <button
                      type="button"
                      onClick={() => setRatingTarget(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      Rate Session (1–5)
                    </button>
                  )}

                  {isCompleted && booking.rating && (
                    <span className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                      Rating Submitted
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel booking ${cancelTarget?.id || ''}?`}
        description={
          cancelTarget
            ? `This will cancel "${cancelTarget.offerTitle}" and immediately release the time slot back to the marketplace.`
            : ''
        }
        details={
          cancelTarget && cancelPreview ? (
            <div className="space-y-1.5 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Policy Applied</span>
                <span className="font-semibold text-zinc-950 dark:text-zinc-100">
                  {cancelPreview.isFullRefund ? '≥ 2 hours notice (100%)' : '< 2 hours notice (50% floored)'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Credits Refunded</span>
                <span className="font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                  +{cancelPreview.refundAmount} cr
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Non-Refunded Pool</span>
                <span className="font-mono-code font-semibold text-zinc-800 dark:text-zinc-300">
                  {cancelPreview.retainedAmount} cr
                </span>
              </div>
            </div>
          ) : null
        }
        confirmLabel="Confirm Cancellation"
        variant="danger"
        onConfirm={() => {
          if (cancelTarget) {
            cancelBooking(cancelTarget.id);
          }
          setCancelTarget(null);
        }}
        onClose={() => setCancelTarget(null)}
      />

      <RatingModal
        booking={ratingTarget}
        onSubmit={submitRating}
        onClose={() => setRatingTarget(null)}
      />
    </div>
  );
}
