import React from 'react';
import { ChevronDown, Menu, Moon, Sparkles, Sun, Wallet } from 'lucide-react';
import { ROLL_NUMBER } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { getAvatarGradient } from '../utils/categoryTheme.js';

export default function TopBar({ onOpenMobileNav, onOpenWallet, showThemeToggle = true }) {
  const {
    state,
    selectedMember,
    selectedBalance,
    memberBalances,
    conservation,
    switchMember,
    darkMode,
    toggleDarkMode,
  } = useSkillSwap();

  return (
    <header className="sticky top-0 z-20 border-b border-zinc-200/80 bg-white/80 backdrop-blur-xl transition-colors dark:border-zinc-800/80 dark:bg-[#09090B]/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileNav}
            aria-label="Open navigation menu"
            className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-2xs transition hover:bg-zinc-50 active:scale-95 lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Menu className="h-4.5 w-4.5" aria-hidden="true" />
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200/90 bg-zinc-50/90 px-3 py-1 font-mono-code text-xs font-semibold text-zinc-800 shadow-2xs dark:border-violet-500/30 dark:bg-zinc-900 dark:text-zinc-200">
            <Sparkles className="h-3 w-3 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
            Roll Number: {ROLL_NUMBER}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Demo Member Switcher with Avatar */}
          <div className="relative flex items-center rounded-xl border border-zinc-200/90 bg-white pl-1.5 pr-2 py-1 shadow-2xs transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-bold ${getAvatarGradient(
                selectedMember.accent
              )}`}
            >
              {selectedMember.initials}
            </span>
            <label htmlFor="topbar-member-select" className="sr-only">
              Active member
            </label>
            <select
              id="topbar-member-select"
              value={selectedMember.id}
              onChange={(e) => switchMember(e.target.value)}
              className="appearance-none bg-transparent pl-2 pr-5 py-0.5 text-xs font-semibold text-zinc-800 focus:outline-none dark:text-zinc-100"
            >
              {state.members.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {m.name} ({memberBalances[m.id] ?? 0} cr)
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-zinc-400"
              aria-hidden="true"
            />
          </div>

          {/* Live Credit Balance Pill */}
          <button
            type="button"
            onClick={onOpenWallet}
            title="Open Credit Wallet & Ledger"
            className="group inline-flex items-center gap-2 rounded-xl border border-emerald-200/90 bg-emerald-50/80 px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-2xs transition hover:bg-emerald-100/80 active:scale-[0.98] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
          >
            <Wallet
              className="h-3.5 w-3.5 text-emerald-600 transition-transform group-hover:scale-110 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span key={`${selectedMember.id}-${selectedBalance}`} className="font-mono-code animate-balance-pop">
              {selectedBalance} cr
            </span>
            {conservation.memberOutgoingEscrow > 0 && (
              <span className="hidden sm:inline border-l border-emerald-300/70 pl-2 text-[11px] font-medium text-emerald-700/80 dark:border-emerald-500/30 dark:text-emerald-300/80">
                {conservation.memberOutgoingEscrow} escrow
              </span>
            )}
          </button>

          {/* Animated Sun / Moon Theme Toggle */}
          {showThemeToggle && (
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-600 shadow-2xs transition hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-950 active:scale-95 dark:border-zinc-800 dark:bg-zinc-900 dark:text-violet-300 dark:hover:border-violet-500/40 dark:hover:bg-zinc-800"
            >
              <Sun
                className={`h-4 w-4 transition-all duration-300 ${
                  darkMode ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0 absolute'
                }`}
                aria-hidden="true"
              />
              <Moon
                className={`h-4 w-4 transition-all duration-300 ${
                  darkMode ? 'rotate-90 scale-0 opacity-0 absolute' : 'rotate-0 scale-100 opacity-100'
                }`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
