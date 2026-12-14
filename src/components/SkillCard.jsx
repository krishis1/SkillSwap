import React from 'react';
import { ArrowUpRight, Clock, Coins, Lock, Star, UserCheck } from 'lucide-react';
import { getAvatarGradient, getCategoryTheme } from '../utils/categoryTheme.js';
import { CategoryBadge, LevelBadge } from './StatusBadge.jsx';

export default function SkillCard({ offer, selectedMemberId, onSelectOffer, index = 0 }) {
  const isOwnOffer = offer.mentorId === selectedMemberId;
  const isDisabled = isOwnOffer || offer.isFullyBooked;
  const { accentBar } = getCategoryTheme(offer.category);

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 30, 240)}ms` }}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-lg hover:shadow-zinc-900/5 animate-card-in dark:border-zinc-800 dark:bg-[#18181B] dark:hover:border-violet-500/40 dark:hover:shadow-violet-950/30"
    >
      {/* Subtle Category Accent Hairline */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-75 transition-opacity group-hover:opacity-100 ${accentBar}`}
      />

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={offer.category} />
            <LevelBadge level={offer.level} />
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-xs font-bold ${
              offer.cost >= 4
                ? 'bg-indigo-600 text-white shadow-2xs dark:bg-violet-500/20 dark:text-violet-200 dark:ring-1 dark:ring-violet-500/40'
                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
            }`}
          >
            <Coins className="h-3 w-3" aria-hidden="true" />
            {offer.cost} cr
          </span>
        </div>

        <h3 className="mt-3.5 text-[15px] font-bold leading-snug text-zinc-950 transition-colors group-hover:text-indigo-700 dark:text-zinc-50 dark:group-hover:text-violet-300">
          {offer.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {offer.description}
        </p>
      </div>

      <div className="mt-4 border-t border-zinc-100 pt-4 dark:border-zinc-800/80">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-bold shadow-2xs ${getAvatarGradient(
                offer.mentorAccent
              )}`}
            >
              {offer.mentorInitials}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {offer.mentorName}
              </p>
              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                {isOwnOffer ? 'Your listing' : offer.mentorRole || 'Peer mentor'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-zinc-50 px-2 py-1 text-xs font-semibold text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
            <Star
              className={`h-3.5 w-3.5 ${
                offer.ratingCount > 0 ? 'fill-amber-400 text-amber-400' : 'text-zinc-300 dark:text-zinc-600'
              }`}
              aria-hidden="true"
            />
            {offer.ratingCount > 0 ? (
              <span className="font-mono-code">
                {offer.ratingAverage.toFixed(1)}{' '}
                <span className="font-sans text-[11px] font-normal text-zinc-400">
                  ({offer.ratingCount})
                </span>
              </span>
            ) : (
              <span className="text-[11px] font-medium text-zinc-400">New</span>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" aria-hidden="true" />
            {offer.duration} min
          </span>
          <span
            className={`inline-flex items-center gap-1.5 font-semibold ${
              offer.isFullyBooked
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                offer.isFullyBooked ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
            {offer.isFullyBooked
              ? 'Fully Booked'
              : `${offer.availableSlotCount} ${offer.availableSlotCount === 1 ? 'slot' : 'slots'} open`}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onSelectOffer(offer)}
          className={`mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:focus-visible:ring-violet-500 ${
            isDisabled
              ? 'cursor-not-allowed border border-zinc-200 bg-zinc-100/80 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-500'
              : 'bg-zinc-950 text-white shadow-xs hover:bg-indigo-600 active:scale-[0.98] dark:bg-violet-600 dark:hover:bg-violet-500'
          }`}
        >
          {isOwnOffer ? (
            <>
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Your Offer (Self-Booking Disabled)
            </>
          ) : offer.isFullyBooked ? (
            <>
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Fully Booked
            </>
          ) : (
            <>
              <span>Book Time Slot</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </article>
  );
}
