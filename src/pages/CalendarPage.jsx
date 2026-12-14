import React, { useMemo } from 'react';
import { CalendarDays, Clock, GraduationCap, User } from 'lucide-react';
import { BOOKING_STATUS } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { formatTimeOnly, toLocalDateInputValue, toMs } from '../utils/dateUtils.js';
import { BookingStatusBadge } from '../components/StatusBadge.jsx';

export default function CalendarPage() {
  const { nowMs, selectedMember, myBookings, incomingMentorBookings } = useSkillSwap();

  const days = useMemo(() => {
    const list = [];
    for (let offset = 0; offset < 7; offset += 1) {
      const d = new Date(nowMs);
      d.setDate(d.getDate() + offset);
      const key = toLocalDateInputValue(d.getTime());
      const label = new Intl.DateTimeFormat('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(d);
      list.push({ key, label, isToday: offset === 0 });
    }
    return list;
  }, [nowMs]);

  const eventsByDay = useMemo(() => {
    const grouped = new Map(days.map((d) => [d.key, []]));

    const addEvent = (booking, role) => {
      if (booking.status === BOOKING_STATUS.CANCELLED) return;
      const startMs = toMs(booking.startTime);
      if (!Number.isFinite(startMs)) return;
      const key = toLocalDateInputValue(startMs);
      if (!grouped.has(key)) return;
      grouped.get(key).push({
        ...booking,
        role,
        startMs,
      });
    };

    myBookings.forEach((b) => addEvent(b, 'Learner'));
    incomingMentorBookings.forEach((b) => addEvent(b, 'Mentor'));

    for (const [, items] of grouped) {
      items.sort((a, b) => a.startMs - b.startMs);
    }
    return grouped;
  }, [days, myBookings, incomingMentorBookings]);

  return (
    <div className="space-y-6 animate-subtle-in">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
            7-Day Schedule Calendar
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Upcoming learning and mentoring sessions for {selectedMember.name} across the next 7 days.
          </p>
        </div>
        <div className="inline-flex items-center gap-3 rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-xs text-zinc-600 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B] dark:text-zinc-300">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <User className="h-3.5 w-3.5 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
            Learner
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <GraduationCap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            Mentor
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-7">
        {days.map((day, idx) => {
          const dayEvents = eventsByDay.get(day.key) || [];
          return (
            <section
              key={day.key}
              style={{ animationDelay: `${idx * 30}ms` }}
              className={`flex min-h-[220px] flex-col rounded-2xl border p-3.5 shadow-xs animate-card-in ${
                day.isToday
                  ? 'border-indigo-300 bg-indigo-50/40 dark:border-violet-500/40 dark:bg-violet-500/10'
                  : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#18181B]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2 dark:border-zinc-800">
                <span className="text-xs font-bold text-zinc-950 dark:text-zinc-100">
                  {day.label}
                </span>
                {day.isToday && (
                  <span className="rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-violet-600">
                    Today
                  </span>
                )}
              </div>

              <div className="mt-3 flex-1 space-y-2">
                {dayEvents.length === 0 ? (
                  <div className="flex h-28 flex-col items-center justify-center text-center text-[11px] text-zinc-400">
                    <CalendarDays className="mb-1 h-4 w-4 opacity-50" aria-hidden="true" />
                    No sessions
                  </div>
                ) : (
                  dayEvents.map((ev) => (
                    <div
                      key={`${ev.role}-${ev.id}`}
                      className="rounded-xl border border-zinc-200/80 bg-white p-2.5 text-[11px] shadow-2xs dark:border-zinc-700 dark:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 font-semibold text-zinc-800 dark:text-zinc-200">
                          {ev.role === 'Mentor' ? (
                            <GraduationCap className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          ) : (
                            <User className="h-3 w-3 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
                          )}
                          {ev.role}
                        </span>
                        <span className="font-mono-code text-[10px] text-zinc-400">{ev.id}</span>
                      </div>
                      <p className="mt-1 font-bold leading-snug text-zinc-950 dark:text-zinc-100">
                        {ev.offerTitle}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatTimeOnly(ev.startTime)} ({ev.duration}m)
                      </p>
                      <div className="mt-1.5">
                        <BookingStatusBadge status={ev.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
