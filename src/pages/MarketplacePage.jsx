import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpDown,
  Award,
  CalendarCheck2,
  Coins,
  FilterX,
  GraduationCap,
  Layers,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  BOOKING_STATUS,
  CATEGORIES,
  INITIAL_CREDITS,
  LEVELS,
  MAX_ACTIVE_BOOKINGS,
  ROLL_NUMBER,
} from '../data/constants.js';
import { useSkillSwap } from '../context/SkillSwapContext.jsx';
import {
  filterAndSortOffers,
  getCategoryRecommendations,
  getOfferAvailableSlots,
} from '../services/skillSwapService.js';
import { getCategoryTheme } from '../utils/categoryTheme.js';
import EmptyState from '../components/EmptyState.jsx';
import SkillCard from '../components/SkillCard.jsx';
import SlotPickerModal from '../components/SlotPickerModal.jsx';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Start with 10 Time Credits',
    description:
      'Every member begins with 10 credits. Balance is always derived strictly from your verified ledger.',
    Icon: Coins,
  },
  {
    step: '02',
    title: 'Book Slots Backed by Escrow',
    description:
      'Credits move safely into escrow on booking. Cancel ≥2h early for 100% refund or learn conflict-free.',
    Icon: ShieldCheck,
  },
  {
    step: '03',
    title: 'Teach Peers & Earn Reputation',
    description:
      'Complete sessions in Mentor Desk to unlock escrow payouts and build verified peer ratings.',
    Icon: Award,
  },
];

export default function MarketplacePage({
  onNavigateToSessions,
  onNavigateToWallet,
  onNavigateToMentor,
}) {
  const { state, nowMs, selectedMember, selectedBalance, activeBookings, conservation } =
    useSkillSwap();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('recommended');
  const [modalOffer, setModalOffer] = useState(null);
  const gridRef = useRef(null);

  const filteredOffers = useMemo(
    () =>
      filterAndSortOffers(
        state.offers,
        state.members,
        state.bookings,
        state.ratings,
        { search, category, level, sortBy },
        nowMs
      ),
    [state.offers, state.members, state.bookings, state.ratings, search, category, level, sortBy, nowMs]
  );

  const hasActiveFilters =
    search.trim() !== '' || category !== 'All' || level !== 'All' || sortBy !== 'recommended';

  const openBookableCount = useMemo(
    () =>
      filteredOffers.filter((o) => o.mentorId !== selectedMember.id && !o.isFullyBooked).length,
    [filteredOffers, selectedMember.id]
  );

  const platformStats = useMemo(() => {
    const totalOpenSlots = state.offers.reduce(
      (sum, offer) => sum + getOfferAvailableSlots(offer, state.bookings, nowMs).length,
      0
    );
    const completedCount = state.bookings.filter(
      (b) => b.status === BOOKING_STATUS.COMPLETED
    ).length;
    const avgPeerRating =
      state.ratings.length > 0
        ? (state.ratings.reduce((s, r) => s + r.score, 0) / state.ratings.length).toFixed(1)
        : '—';
    return {
      totalOpenSlots,
      completedCount,
      avgPeerRating,
      ratingCount: state.ratings.length,
    };
  }, [state.offers, state.bookings, state.ratings, nowMs]);

  const recommendations = useMemo(
    () => getCategoryRecommendations(state, selectedMember.id, nowMs, 3),
    [state, selectedMember.id, nowMs]
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('recommended');
  };

  const scrollToMarketplace = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-7 animate-subtle-in">
      {/* Premium Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-200/80 bg-gradient-to-br from-white via-indigo-50/50 to-emerald-50/50 p-6 shadow-sm animate-hero-gradient sm:p-8 dark:border-zinc-800/90 dark:from-[#121218] dark:via-[#18181B] dark:to-[#101917]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl dark:bg-violet-500/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-500/10"
        />

        <div className="relative z-10 flex flex-col justify-between gap-7 xl:flex-row xl:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-indigo-700 shadow-2xs backdrop-blur-xs dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Peer Time-Credit Exchange
              </span>
              <span className="inline-flex items-center rounded-full border border-zinc-200 bg-white/90 px-3 py-1 font-mono-code text-xs font-bold text-zinc-900 shadow-2xs dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100">
                Roll Number: {ROLL_NUMBER}
              </span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
              Teach what you know.{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-emerald-600 bg-clip-text text-transparent dark:from-violet-400 dark:to-emerald-400">
                Learn what you love.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Trade 30- and 60-minute peer mentoring sessions using time credits instead of money.
              Every student starts with {INITIAL_CREDITS} credits protected by atomic escrow and
              transparent ledger accounting.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToMarketplace}
                className="inline-flex items-center gap-2 rounded-xl bg-zinc-950 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-600 active:scale-[0.98] dark:bg-violet-600 dark:hover:bg-violet-500"
              >
                Explore Skills ({state.offers.length})
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNavigateToMentor}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white/90 px-4 py-2.5 text-xs font-semibold text-zinc-800 shadow-2xs transition hover:border-zinc-300 hover:bg-white active:scale-[0.98] dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <GraduationCap className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Open Mentor Desk
              </button>
            </div>
          </div>

          {/* Interactive Real-Data Product Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:w-[440px] xl:grid-cols-2 xl:shrink-0">
            <button
              type="button"
              onClick={onNavigateToWallet}
              className="group rounded-2xl border border-zinc-200/80 bg-white/85 p-4 text-left shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-violet-500/40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Live Balance</span>
                <Coins className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </div>
              <p
                key={`${selectedMember.id}-${selectedBalance}`}
                className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 animate-balance-pop dark:text-white"
              >
                {selectedBalance} <span className="text-xs font-medium text-zinc-400">cr</span>
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {activeBookings.length}/{MAX_ACTIVE_BOOKINGS} active slots used
              </p>
            </button>

            <button
              type="button"
              onClick={scrollToMarketplace}
              className="group rounded-2xl border border-zinc-200/80 bg-white/85 p-4 text-left shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-violet-500/40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Open Slots</span>
                <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-600 dark:text-violet-400" aria-hidden="true" />
              </div>
              <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
                {platformStats.totalOpenSlots}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                Across {state.offers.length} peer offers
              </p>
            </button>

            <button
              type="button"
              onClick={onNavigateToSessions}
              className="group rounded-2xl border border-zinc-200/80 bg-white/85 p-4 text-left shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-violet-500/40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Completed</span>
                <Award className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              </div>
              <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
                {platformStats.completedCount}
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {platformStats.avgPeerRating}★ ({platformStats.ratingCount} reviews)
              </p>
            </button>

            <button
              type="button"
              onClick={onNavigateToWallet}
              className="group rounded-2xl border border-zinc-200/80 bg-white/85 p-4 text-left shadow-2xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-violet-500/40"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                <span>Conserved Pool</span>
                <Scale className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              </div>
              <p className="mt-1.5 font-mono-code text-2xl font-bold text-zinc-950 dark:text-white">
                {conservation.accountedTotal} <span className="text-xs font-medium text-zinc-400">cr</span>
              </p>
              <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                {conservation.activeEscrowTotal} cr in escrow
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* How SkillSwap Works */}
      <section aria-label="How SkillSwap works" className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {HOW_IT_WORKS.map(({ step, title, description, Icon }) => (
          <div
            key={step}
            className="flex items-start gap-3.5 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-zinc-800 dark:bg-[#18181B]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30">
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono-code text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  STEP {step}
                </span>
              </div>
              <h4 className="mt-0.5 text-xs font-bold text-zinc-950 dark:text-zinc-100">{title}</h4>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {description}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Category-Based Recommendations */}
      {recommendations.length > 0 && !hasActiveFilters && (
        <section
          aria-label="Recommended for you"
          className="rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-white to-indigo-50/50 p-4 shadow-2xs dark:border-emerald-500/25 dark:from-emerald-950/25 dark:via-[#18181B] dark:to-violet-950/20"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-100">
                Recommended for {selectedMember.name}
              </h2>
            </div>
            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              Matched by category affinity &amp; peer ratings
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {recommendations.map((rec) => {
              const { Icon } = getCategoryTheme(rec.category);
              return (
                <div
                  key={`rec-${rec.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-white/95 p-3 shadow-2xs transition hover:border-emerald-300 dark:border-zinc-800 dark:bg-zinc-900/90 dark:hover:border-emerald-500/40"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        {rec.recommendationReason}
                      </p>
                      <p className="truncate text-xs font-bold text-zinc-950 dark:text-zinc-100">
                        {rec.title}
                      </p>
                      <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                        {rec.mentorName} · {rec.cost} cr · {rec.availableSlotCount} open
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOffer(rec)}
                    className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 active:scale-95"
                  >
                    Book
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Interactive Chips & Dropdown Controls */}
      <section
        ref={gridRef}
        aria-label="Filter and sort skill offers"
        className="rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-[#18181B]"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <label
              htmlFor="marketplace-search"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Search skill or mentor
            </label>
            <div className="relative mt-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="marketplace-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. React, Figma, Priya..."
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pl-9 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500 dark:focus:ring-violet-500/20"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="marketplace-category"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Category
            </label>
            <select
              id="marketplace-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="marketplace-level"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Level
            </label>
            <select
              id="marketplace-level"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
            >
              <option value="All">All Levels</option>
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="marketplace-sort"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Sort By
            </label>
            <div className="relative mt-1">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <select
                id="marketplace-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 py-2 pl-8 pr-3 text-sm text-zinc-950 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500"
              >
                <option value="recommended">Recommended</option>
                <option value="cost-asc">Cost: Low to High</option>
                <option value="cost-desc">Cost: High to Low</option>
                <option value="rating-desc">Rating: Highest</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Category Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
            <Layers className="h-3 w-3" aria-hidden="true" />
            Quick filter:
          </span>
          {['All', ...CATEGORIES].map((cat) => {
            const active = category === cat;
            const { Icon } = getCategoryTheme(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                  active
                    ? 'bg-zinc-950 text-white dark:bg-violet-600'
                    : 'border border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                {cat !== 'All' && <Icon className="h-3 w-3" aria-hidden="true" />}
                {cat}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
          <span>
            Showing{' '}
            <strong className="font-mono-code text-zinc-900 dark:text-zinc-100">
              {filteredOffers.length}
            </strong>{' '}
            {filteredOffers.length === 1 ? 'offer' : 'offers'} ({openBookableCount} bookable for{' '}
            <strong className="text-zinc-900 dark:text-zinc-100">{selectedMember.name}</strong>)
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700 dark:text-violet-400 dark:hover:text-violet-300"
            >
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No skill offers match your filters"
          description="Try broadening your search query or clearing the category and level filters."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="rounded-xl bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-violet-600 dark:hover:bg-violet-500"
            >
              Reset All Filters
            </button>
          }
        />
      ) : (
        <div
          key={`${category}-${level}-${sortBy}-${search}`}
          className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredOffers.map((offer, idx) => (
            <SkillCard
              key={offer.id}
              index={idx}
              offer={offer}
              selectedMemberId={selectedMember.id}
              onSelectOffer={(item) => setModalOffer(item)}
            />
          ))}
        </div>
      )}

      <SlotPickerModal
        offer={modalOffer}
        onClose={() => setModalOffer(null)}
        onNavigateToSessions={onNavigateToSessions}
      />
    </div>
  );
}
