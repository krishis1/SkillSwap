import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Download,
  Lock,
  ReceiptText,
  RotateCcw,
  Scale,
  TrendingUp,
} from 'lucide-react';
import { INITIAL_CREDITS, LEDGER_TYPES } from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import { formatDateTime, toMs } from '../utils/dateUtils.js';
import { buildLedgerCsv, formatSignedCredits } from '../utils/formatUtils.js';
import EmptyState from '../components/EmptyState.jsx';

const LEDGER_FILTERS = ['ALL', LEDGER_TYPES.BOOKING, LEDGER_TYPES.REFUND, LEDGER_TYPES.EARNING];

const TYPE_META = {
  [LEDGER_TYPES.BOOKING]: {
    label: 'Spending Hold',
    Icon: ArrowUpRight,
    iconBox: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
    badge:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30',
  },
  [LEDGER_TYPES.REFUND]: {
    label: 'Refund',
    Icon: RotateCcw,
    iconBox: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    badge:
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  [LEDGER_TYPES.EARNING]: {
    label: 'Mentor Earning',
    Icon: ArrowDownLeft,
    iconBox: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
};

export default function WalletPage({ showCsvExport = true }) {
  const { selectedMember, selectedBalance, myLedger, conservation, pushToast } = useSkillSwap();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [hoveredEntryId, setHoveredEntryId] = useState(null);

  const summary = useMemo(() => {
    let earned = 0;
    let spent = 0;
    let refunded = 0;
    let delta = 0;
    for (const entry of myLedger) {
      const amt = Number(entry.amount) || 0;
      delta += amt;
      if (entry.type === LEDGER_TYPES.EARNING) earned += amt;
      else if (entry.type === LEDGER_TYPES.BOOKING) spent += Math.abs(amt);
      else if (entry.type === LEDGER_TYPES.REFUND) refunded += amt;
    }
    return { earned, spent, refunded, delta };
  }, [myLedger]);

  // Chronological ledger steps for interactive transaction visualization
  const timelineSteps = useMemo(() => {
    const asc = [...myLedger].sort((a, b) => toMs(a.createdAt) - toMs(b.createdAt));
    let running = INITIAL_CREDITS;
    return asc.map((entry) => {
      running += Number(entry.amount) || 0;
      return {
        ...entry,
        runningBalance: running,
      };
    });
  }, [myLedger]);

  const activeTimelineEntry = useMemo(() => {
    if (timelineSteps.length === 0) return null;
    if (hoveredEntryId) {
      return timelineSteps.find((s) => s.id === hoveredEntryId) || timelineSteps[timelineSteps.length - 1];
    }
    return timelineSteps[timelineSteps.length - 1];
  }, [timelineSteps, hoveredEntryId]);

  const maxMagnitude = useMemo(() => {
    let maxVal = INITIAL_CREDITS;
    for (const step of timelineSteps) {
      maxVal = Math.max(maxVal, step.runningBalance, Math.abs(step.amount));
    }
    return maxVal;
  }, [timelineSteps]);

  const visibleLedger = useMemo(() => {
    if (typeFilter === 'ALL') return myLedger;
    return myLedger.filter((entry) => entry.type === typeFilter);
  }, [myLedger, typeFilter]);

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(visibleLedger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${selectedMember.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Ledger exported',
      description: `Downloaded ${visibleLedger.length} ledger rows as CSV.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 animate-subtle-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-zinc-950 dark:text-white">
            Credit Wallet &amp; Ledger
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Live balance for {selectedMember.name} derived exclusively from {INITIAL_CREDITS} base credits plus ledger entries.
          </p>
        </div>

        {showCsvExport && (
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleLedger.length === 0}
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:bg-zinc-50 active:scale-[0.98] disabled:opacity-50 dark:border-zinc-800 dark:bg-[#18181B] dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Ledger CSV
          </button>
        )}
      </div>

      {/* Fintech Balance Hero + Summary Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl border border-indigo-900/20 bg-gradient-to-br from-zinc-950 via-indigo-950 to-zinc-900 p-6 text-white shadow-lg lg:col-span-5 dark:border-violet-500/30 dark:from-[#16161C] dark:via-[#18181B] dark:to-[#0E1715]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/20 blur-2xl"
          />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Available Balance
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-emerald-400 ring-1 ring-white/15">
                <Coins className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <div className="my-5">
              <p
                key={`${selectedMember.id}-${selectedBalance}`}
                className="font-mono-code text-4xl font-extrabold tracking-tight text-white animate-balance-pop"
              >
                {selectedBalance} <span className="text-lg font-medium text-zinc-400">cr</span>
              </p>
              <p className="mt-2 inline-flex rounded-lg bg-white/10 px-2.5 py-1 font-mono-code text-xs text-emerald-300 ring-1 ring-white/10">
                {INITIAL_CREDITS} base {formatSignedCredits(summary.delta)} ledger = {selectedBalance} cr
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-[11px] text-zinc-400">Earned</p>
                <p className="mt-0.5 font-mono-code font-bold text-emerald-400">+{summary.earned} cr</p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Spent</p>
                <p className="mt-0.5 font-mono-code font-bold text-rose-300">-{summary.spent} cr</p>
              </div>
              <div>
                <p className="text-[11px] text-zinc-400">Refunds</p>
                <p className="mt-0.5 font-mono-code font-bold text-amber-300">+{summary.refunded} cr</p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Ledger Visualization */}
        <div className="flex flex-col justify-between rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-xs lg:col-span-7 dark:border-zinc-800 dark:bg-[#18181B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-violet-500/15 dark:text-violet-400">
                <Activity className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-100">
                  Interactive Ledger Flow
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Hover or focus any transaction bar to inspect balance impact
                </p>
              </div>
            </div>
            {activeTimelineEntry && (
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-right text-[11px] dark:border-zinc-700 dark:bg-zinc-900">
                <span className="font-mono-code font-bold text-zinc-900 dark:text-zinc-100">
                  {activeTimelineEntry.id} · {activeTimelineEntry.bookingId}
                </span>{' '}
                <span
                  className={`ml-1 font-mono-code font-bold ${
                    activeTimelineEntry.amount < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  ({formatSignedCredits(activeTimelineEntry.amount)} cr → {activeTimelineEntry.runningBalance} cr)
                </span>
              </div>
            )}
          </div>

          {timelineSteps.length === 0 ? (
            <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 py-8 text-center dark:border-zinc-800">
              <TrendingUp className="mb-2 h-5 w-5 text-zinc-400" aria-hidden="true" />
              <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Steady at {INITIAL_CREDITS} initial credits
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Book or complete a mentoring session to plot live ledger activity.
              </p>
            </div>
          ) : (
            <div className="mt-4">
              <div
                className="flex h-36 items-end gap-2 rounded-2xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/70"
                role="list"
                aria-label="Ledger balance timeline"
              >
                {/* Initial 10-credit baseline bar */}
                <div className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-24 w-full items-end justify-center">
                    <div
                      style={{ height: `${Math.max(14, (INITIAL_CREDITS / maxMagnitude) * 100)}%` }}
                      className="w-full max-w-[34px] rounded-t-lg bg-zinc-300 transition-all dark:bg-zinc-700"
                      title={`Initial grant: ${INITIAL_CREDITS} cr`}
                    />
                  </div>
                  <span className="font-mono-code text-[10px] text-zinc-400">Start</span>
                </div>

                {timelineSteps.map((step) => {
                  const pct = Math.max(12, Math.round((step.runningBalance / maxMagnitude) * 100));
                  const isActive = activeTimelineEntry?.id === step.id;
                  const barTone =
                    step.type === LEDGER_TYPES.EARNING
                      ? 'bg-emerald-500 hover:bg-emerald-400'
                      : step.type === LEDGER_TYPES.REFUND
                        ? 'bg-amber-400 hover:bg-amber-300'
                        : 'bg-indigo-500 hover:bg-indigo-400 dark:bg-violet-500 dark:hover:bg-violet-400';

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onMouseEnter={() => setHoveredEntryId(step.id)}
                      onFocus={() => setHoveredEntryId(step.id)}
                      aria-label={`${step.id}: ${formatSignedCredits(step.amount)} cr, balance ${step.runningBalance} cr`}
                      className="flex flex-1 flex-col items-center gap-1.5 focus:outline-none"
                    >
                      <div className="flex h-24 w-full items-end justify-center">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full max-w-[34px] rounded-t-lg transition-all duration-200 ${barTone} ${
                            isActive ? 'ring-2 ring-zinc-950/30 dark:ring-white/40' : 'opacity-85'
                          }`}
                        />
                      </div>
                      <span className="font-mono-code text-[10px] font-semibold text-zinc-600 dark:text-zinc-400">
                        {formatSignedCredits(step.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <Lock className="h-3 w-3 text-indigo-500 dark:text-violet-400" aria-hidden="true" />
                    Your Escrow Holds
                  </span>
                  <span className="mt-0.5 block font-mono-code font-bold text-zinc-950 dark:text-white">
                    {conservation.memberOutgoingEscrow} cr
                  </span>
                </div>
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Pending Mentor Payouts</span>
                  <span className="mt-0.5 block font-mono-code font-bold text-emerald-600 dark:text-emerald-400">
                    {conservation.memberIncomingEscrow} cr
                  </span>
                </div>
                <div className="col-span-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3 py-2 text-xs sm:col-span-1 dark:border-zinc-800 dark:bg-zinc-900">
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400">Retained Late Fees</span>
                  <span className="mt-0.5 block font-mono-code font-bold text-amber-600 dark:text-amber-400">
                    {conservation.memberRetainedCancellation} cr
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* System Credit Conservation Audit */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 px-5 py-3.5 text-xs sm:flex-row sm:items-center dark:border-emerald-500/25 dark:bg-emerald-500/10">
        <div className="flex items-center gap-2.5 text-emerald-950 dark:text-emerald-200">
          <Scale className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          <span>
            <strong>Credit Conservation Audit:</strong> Member Balances ({conservation.memberBalanceSum}) + Active Escrow ({conservation.activeEscrowTotal}) + Non-Refunded Cancellation Pool ({conservation.nonRefundedCancellationTotal}) ={' '}
            <strong className="font-mono-code">
              {conservation.accountedTotal}/{conservation.expectedTotal} cr
            </strong>
          </span>
        </div>
        <span className="inline-flex items-center gap-1 self-start rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white sm:self-auto">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {conservation.isConserved ? 'Conserved' : 'Mismatch'}
        </span>
      </div>

      {/* Ledger Filters + Table */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-[#18181B]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
          <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-100">
            Transaction History ({visibleLedger.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {LEDGER_FILTERS.map((f) => {
              const active = typeFilter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTypeFilter(f)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                    active
                      ? 'bg-zinc-950 text-white dark:bg-violet-600'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {f === 'ALL' ? 'All Entries' : TYPE_META[f].label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleLedger.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={ReceiptText}
              title="No ledger entries yet"
              description={`${selectedMember.name} currently holds the full ${INITIAL_CREDITS} starting credits with zero debits or earnings recorded.`}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400">
                  <th className="px-5 py-3">Entry</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Session Ref</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {visibleLedger.map((entry) => {
                  const meta = TYPE_META[entry.type] || {
                    label: entry.type,
                    Icon: Activity,
                    iconBox: 'bg-zinc-100 text-zinc-600',
                    badge: 'bg-zinc-100 text-zinc-700 border-zinc-200',
                  };
                  const { Icon } = meta;
                  const isNegative = entry.amount < 0;
                  const isZero = entry.amount === 0;
                  return (
                    <tr
                      key={entry.id}
                      className="transition hover:bg-zinc-50/80 dark:hover:bg-zinc-900/60"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${meta.iconBox}`}>
                            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="font-mono-code font-semibold text-zinc-800 dark:text-zinc-200">
                            {entry.id}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-zinc-600 dark:text-zinc-400">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono-code font-semibold text-zinc-900 dark:text-zinc-200">
                        {entry.bookingId}
                      </td>
                      <td className="max-w-sm px-5 py-3.5 text-zinc-600 dark:text-zinc-300">
                        {entry.description}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-mono-code text-sm font-bold ${
                          isNegative
                            ? 'text-rose-600 dark:text-rose-400'
                            : isZero
                              ? 'text-zinc-500 dark:text-zinc-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {formatSignedCredits(entry.amount)} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
