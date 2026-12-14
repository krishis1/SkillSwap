import React from 'react';
import { BOOKING_STATUS } from '../data/constants.js';
import { getCategoryTheme } from '../utils/categoryTheme.js';

const BOOKING_STYLES = {
  [BOOKING_STATUS.BOOKED]:
    'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  [BOOKING_STATUS.COMPLETED]:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  [BOOKING_STATUS.CANCELLED]:
    'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
};

const LEVEL_STYLES = {
  Beginner:
    'bg-emerald-50/90 text-emerald-700 border-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/25',
  Intermediate:
    'bg-amber-50/90 text-amber-700 border-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/25',
  Advanced:
    'bg-indigo-50/90 text-indigo-700 border-indigo-200/70 dark:bg-violet-500/10 dark:text-violet-300 dark:border-violet-500/25',
};

export function BookingStatusBadge({ status }) {
  const cls =
    BOOKING_STYLES[status] ||
    'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === BOOKING_STATUS.COMPLETED
            ? 'bg-emerald-500'
            : status === BOOKING_STATUS.CANCELLED
              ? 'bg-rose-500'
              : 'bg-indigo-500 dark:bg-violet-400'
        }`}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}

export function LevelBadge({ level }) {
  const cls =
    LEVEL_STYLES[level] ||
    'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {level}
    </span>
  );
}

export function CategoryBadge({ category }) {
  const { Icon, pill } = getCategoryTheme(category);
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${pill}`}>
      <Icon className="h-3 w-3" aria-hidden="true" />
      {category}
    </span>
  );
}
