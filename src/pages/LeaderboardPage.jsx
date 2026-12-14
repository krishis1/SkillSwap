import React, { useMemo } from 'react';
import { Award, Coins, GraduationCap, Star, Trophy } from 'lucide-react';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { getMentorLeaderboard } from '../services/skillSwapService.js';
import { getAvatarGradient } from '../utils/categoryTheme.js';

export default function LeaderboardPage() {
  const { state, selectedMember } = useSkillSwap();

  const rankings = useMemo(() => getMentorLeaderboard(state), [state]);

  return (
    <div className="space-y-6 animate-subtle-in">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
          Mentor Leaderboard
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Peer mentors ranked by verified ledger earnings, completed teaching sessions, and learner ratings.
        </p>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {rankings.slice(0, 3).map((mentor, idx) => {
          const isSelected = mentor.id === selectedMember.id;
          return (
            <div
              key={mentor.id}
              style={{ animationDelay: `${idx * 50}ms` }}
              className={`rounded-2xl border p-5 shadow-xs animate-card-in ${
                idx === 0
                  ? 'border-amber-300/90 bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/40 dark:border-amber-500/40 dark:from-amber-500/10 dark:via-[#18181B] dark:to-emerald-500/10'
                  : 'border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-[#18181B]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono-code text-xs font-bold ${
                    idx === 0
                      ? 'bg-amber-500 text-white shadow-xs'
                      : idx === 1
                        ? 'bg-zinc-200 text-zinc-800 dark:bg-zinc-700 dark:text-zinc-200'
                        : 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300'
                  }`}
                >
                  <Trophy className="h-3 w-3" aria-hidden="true" />#{idx + 1}
                </span>
                {isSelected && (
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                    Active Profile
                  </span>
                )}
              </div>

              <div className="mt-4 flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br text-sm font-bold shadow-xs ${getAvatarGradient(
                    mentor.accent
                  )}`}
                >
                  {mentor.initials}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-base font-bold text-zinc-950 dark:text-white">
                    {mentor.name}
                  </p>
                  <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                    {mentor.role}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-zinc-100 pt-3 text-center text-xs dark:border-zinc-800">
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Earned</p>
                  <p className="font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                    +{mentor.creditsEarned} cr
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Taught</p>
                  <p className="font-mono-code font-bold text-zinc-950 dark:text-zinc-100">
                    {mentor.completedTaught}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Rating</p>
                  <p className="font-mono-code font-bold text-amber-600 dark:text-amber-400">
                    {mentor.avgRating !== null ? `${mentor.avgRating.toFixed(1)}★` : '—'}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Leaderboard Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-[#18181B]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                <th className="px-5 py-3">Rank</th>
                <th className="px-5 py-3">Mentor</th>
                <th className="px-5 py-3">Offers</th>
                <th className="px-5 py-3">Completed Sessions</th>
                <th className="px-5 py-3">Average Rating</th>
                <th className="px-5 py-3 text-right">Credits Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {rankings.map((mentor, idx) => (
                <tr
                  key={mentor.id}
                  className={
                    mentor.id === selectedMember.id
                      ? 'bg-indigo-50/50 dark:bg-violet-500/10'
                      : 'hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60'
                  }
                >
                  <td className="px-5 py-3.5 font-mono-code font-bold text-zinc-700 dark:text-zinc-300">
                    #{idx + 1}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-bold ${getAvatarGradient(
                          mentor.accent
                        )}`}
                      >
                        {mentor.initials}
                      </span>
                      <div>
                        <p className="font-semibold text-zinc-950 dark:text-zinc-100">
                          {mentor.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{mentor.role}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-medium text-zinc-700 dark:text-zinc-300">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                      {mentor.offerCount}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono-code font-semibold text-zinc-900 dark:text-zinc-200">
                    <span className="inline-flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 text-indigo-500 dark:text-violet-400" aria-hidden="true" />
                      {mentor.completedTaught}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {mentor.avgRating !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-zinc-900 dark:text-zinc-200">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        {mentor.avgRating.toFixed(1)} ({mentor.ratingCount})
                      </span>
                    ) : (
                      <span className="text-zinc-400">No ratings yet</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                    <span className="inline-flex items-center gap-1">
                      <Coins className="h-3.5 w-3.5" aria-hidden="true" />+{mentor.creditsEarned} cr
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
