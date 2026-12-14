import React from 'react';
import {
  ArrowLeftRight,
  BookOpenCheck,
  CalendarDays,
  Compass,
  GraduationCap,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Trophy,
  Wallet,
  X,
} from 'lucide-react';
import { BOOKING_STATUS } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { getAvatarGradient } from '../utils/categoryTheme.js';
import { toMs } from '../utils/dateUtils.js';

export const NAV_ITEMS = [
  { id: 'marketplace', label: 'Marketplace', icon: Compass },
  { id: 'sessions', label: 'My Sessions', icon: BookOpenCheck },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'mentor', label: 'Mentor Desk', icon: GraduationCap },
];

export const OPTIONAL_NAV_ITEMS = [
  { id: 'calendar', label: 'Schedule Calendar', icon: CalendarDays },
  { id: 'leaderboard', label: 'Mentor Leaderboard', icon: Trophy },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed = false,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onRequestReset,
  showOptionalNav = false,
}) {
  const {
    state,
    nowMs,
    selectedMember,
    selectedBalance,
    memberBalances,
    activeBookings,
    incomingMentorBookings,
    switchMember,
  } = useSkillSwap();

  const readyToCompleteCount = incomingMentorBookings.filter(
    (b) => b.status === BOOKING_STATUS.BOOKED && toMs(b.startTime) <= nowMs
  ).length;

  const navItems = showOptionalNav ? [...NAV_ITEMS, ...OPTIONAL_NAV_ITEMS] : NAV_ITEMS;

  const renderSidebarBody = (isCollapsed, isMobileDrawer = false) => (
    <div className="flex h-full flex-col justify-between border-r border-zinc-200/80 bg-white/95 text-zinc-900 backdrop-blur-xl transition-all duration-200 dark:border-zinc-800/80 dark:bg-[#111114]/95 dark:text-zinc-100">
      <div>
        {/* Brand + Collapse Control */}
        <div
          className={`flex items-center border-b border-zinc-200/70 px-4 py-4 dark:border-zinc-800/80 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white shadow-sm shadow-indigo-500/20 dark:from-violet-500 dark:to-emerald-500">
              <ArrowLeftRight className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            {!isCollapsed && (
              <div className="min-w-0">
                <span className="font-display block truncate text-base font-bold tracking-tight text-zinc-950 dark:text-white">
                  SkillSwap
                </span>
                <p className="truncate text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                  Time-Credit Studio
                </p>
              </div>
            )}
          </div>

          {!isCollapsed && onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="hidden rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 lg:inline-flex dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          )}

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 lg:hidden dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {isCollapsed && onToggleCollapse && (
          <div className="hidden justify-center pt-3 lg:flex">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Primary Navigation */}
        <nav className="space-y-1 px-2.5 py-4" aria-label="Primary navigation">
          {!isCollapsed && (
            <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
              Workspace
            </p>
          )}
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            let badge = null;
            if (item.id === 'sessions' && activeBookings.length > 0) {
              badge = activeBookings.length;
            } else if (item.id === 'wallet') {
              badge = `${selectedBalance} cr`;
            } else if (item.id === 'mentor' && readyToCompleteCount > 0) {
              badge = `${readyToCompleteCount} ready`;
            }

            return (
              <button
                key={item.id}
                type="button"
                title={isCollapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group relative flex w-full items-center rounded-xl py-2.5 text-xs font-semibold transition-all duration-150 active:scale-[0.99] ${
                  isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
                } ${
                  active
                    ? 'bg-indigo-50/90 text-indigo-700 shadow-2xs ring-1 ring-indigo-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:ring-violet-500/30'
                    : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-100'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-indigo-600 transition-all dark:bg-violet-400"
                  />
                )}
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                      active
                        ? 'text-indigo-600 dark:text-violet-400'
                        : 'text-zinc-400 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-200'
                    }`}
                    aria-hidden="true"
                  />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && badge !== null && (
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 font-mono-code text-[10px] font-semibold ${
                      active
                        ? 'bg-indigo-600 text-white dark:bg-violet-500/30 dark:text-violet-200'
                        : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Demo Member Switcher */}
        <div className="border-t border-zinc-200/70 px-2.5 pt-4 dark:border-zinc-800/80">
          {!isCollapsed && (
            <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
              Demo Profiles
            </p>
          )}
          <div className="space-y-1">
            {state.members.map((member) => {
              const selected = member.id === selectedMember.id;
              const bal = memberBalances[member.id] ?? 0;
              return (
                <button
                  key={member.id}
                  type="button"
                  title={isCollapsed ? `${member.name} (${bal} cr)` : undefined}
                  onClick={() => {
                    switchMember(member.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center rounded-xl py-1.5 text-left text-xs transition active:scale-[0.99] ${
                    isCollapsed ? 'justify-center px-1' : 'justify-between px-2.5'
                  } ${
                    selected
                      ? 'bg-zinc-100 font-semibold text-zinc-950 ring-1 ring-zinc-200 dark:bg-zinc-800/90 dark:text-white dark:ring-zinc-700'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-200'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-[10px] font-bold shadow-2xs ${getAvatarGradient(
                        member.accent
                      )}`}
                    >
                      {member.initials}
                      {selected && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-[#111114]" />
                      )}
                    </span>
                    {!isCollapsed && (
                      <span className="truncate">{member.name}</span>
                    )}
                  </span>
                  {!isCollapsed && (
                    <span className="ml-2 shrink-0 font-mono-code text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {bal} cr
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-200/70 p-3 dark:border-zinc-800/80">
        <button
          type="button"
          onClick={onRequestReset}
          title={isCollapsed ? 'Reset Demo Data' : undefined}
          className={`flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 hover:text-zinc-950 active:scale-[0.98] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white`}
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {!isCollapsed && <span>Reset Demo Data</span>}
        </button>
        {!isCollapsed && (
          <p className="mt-2 text-center text-[10px] text-zinc-400 dark:text-zinc-500">
            Local state · Instant switching
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {renderSidebarBody(collapsed)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] animate-subtle-in">
            {renderSidebarBody(false, true)}
          </div>
        </div>
      )}
    </>
  );
}
