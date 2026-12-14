import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { THEME_STORAGE_KEY } from '../data/constants.js';
import {
  bookSession as bookSessionSvc,
  cancelBooking as cancelBookingSvc,
  completeBooking as completeBookingSvc,
  createOffer as createOfferSvc,
  deriveCreditConservation,
  deriveMemberBalance,
  getActiveLearnerBookings,
  getMemberBookings,
  getMemberLedger,
  getMentorIncomingBookings,
  submitRating as submitRatingSvc,
} from '../services/skillSwapService.js';
import { loadOrInitializeState, resetDemoState, saveState } from '../services/storageService.js';

const SkillSwapContext = createContext(null);

export function SkillSwapProvider({ children }) {
  const [state, setState] = useState(() => loadOrInitializeState());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toasts, setToasts] = useState([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return Boolean(globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches);
    } catch {
      return false;
    }
  });

  // Sync dark mode class onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage write errors for theme preference
    }
  }, [darkMode]);

  // Keep real current time ticking every second for live session countdowns
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description = '', variant = 'info' }) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4800);
      return id;
    },
    [dismissToast]
  );

  const selectedMember = useMemo(
    () => state.members.find((m) => m.id === state.selectedMemberId) || state.members[0],
    [state.members, state.selectedMemberId]
  );

  const selectedBalance = useMemo(
    () => deriveMemberBalance(state.ledger, selectedMember.id),
    [state.ledger, selectedMember.id]
  );

  const memberBalances = useMemo(() => {
    const map = {};
    for (const member of state.members) {
      map[member.id] = deriveMemberBalance(state.ledger, member.id);
    }
    return map;
  }, [state.members, state.ledger]);

  const conservation = useMemo(
    () => deriveCreditConservation(state, selectedMember.id),
    [state, selectedMember.id]
  );

  const activeBookings = useMemo(
    () => getActiveLearnerBookings(state.bookings, selectedMember.id),
    [state.bookings, selectedMember.id]
  );

  const myBookings = useMemo(
    () => getMemberBookings(state, selectedMember.id),
    [state, selectedMember.id]
  );

  const myLedger = useMemo(
    () => getMemberLedger(state, selectedMember.id),
    [state, selectedMember.id]
  );

  const incomingMentorBookings = useMemo(
    () => getMentorIncomingBookings(state, selectedMember.id),
    [state, selectedMember.id]
  );

  const switchMember = useCallback(
    (memberId) => {
      const exists = state.members.some((m) => m.id === memberId);
      if (!exists || memberId === state.selectedMemberId) return;
      const target = state.members.find((m) => m.id === memberId);
      const next = { ...state, selectedMemberId: memberId };
      saveState(next);
      setState(next);
      setNowMs(Date.now());
      pushToast({
        title: `Switched to ${target.name}`,
        description: `Live balance: ${deriveMemberBalance(next.ledger, memberId)} credits`,
        variant: 'info',
      });
    },
    [state, pushToast]
  );

  const resetDemo = useCallback(() => {
    setIsTransitioning(true);
    const currentNow = Date.now();
    const fresh = resetDemoState(globalThis.localStorage, currentNow);
    setState(fresh);
    setNowMs(currentNow);
    setTimeout(() => setIsTransitioning(false), 160);
    pushToast({
      title: 'Demo reset complete',
      description: 'Restored 5 members, 15 skill offers, and ledger-consistent scenarios.',
      variant: 'success',
    });
  }, [pushToast]);

  const bookSession = useCallback(
    ({ offerId, slotId }) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const result = bookSessionSvc(
        state,
        { learnerId: selectedMember.id, offerId, slotId },
        currentNow
      );
      if (!result.ok) {
        pushToast({
          title: 'Booking rejected',
          description: result.error,
          variant: 'error',
        });
        return result;
      }
      saveState(result.state);
      setState(result.state);
      pushToast({
        title: `Booked ${result.booking.id}`,
        description: `${result.booking.offerTitle} · ${result.booking.cost} cr held in escrow.`,
        variant: 'success',
      });
      return result;
    },
    [state, selectedMember.id, pushToast]
  );

  const cancelBooking = useCallback(
    (bookingId) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const result = cancelBookingSvc(
        state,
        { bookingId, actorId: selectedMember.id },
        currentNow
      );
      if (!result.ok) {
        pushToast({
          title: 'Cancellation failed',
          description: result.error,
          variant: 'error',
        });
        return result;
      }
      saveState(result.state);
      setState(result.state);
      pushToast({
        title: `Cancelled ${bookingId}`,
        description: `Refunded +${result.refundAmount} cr · Retained ${result.retainedAmount} cr · Slot released.`,
        variant: 'info',
      });
      return result;
    },
    [state, selectedMember.id, pushToast]
  );

  const completeBooking = useCallback(
    (bookingId) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const result = completeBookingSvc(
        state,
        { bookingId, actorId: selectedMember.id },
        currentNow
      );
      if (!result.ok) {
        pushToast({
          title: 'Completion blocked',
          description: result.error,
          variant: 'error',
        });
        return result;
      }
      saveState(result.state);
      setState(result.state);
      pushToast({
        title: `Session ${bookingId} completed`,
        description: `Credited +${result.booking.cost} cr to your wallet.`,
        variant: 'success',
      });
      return result;
    },
    [state, selectedMember.id, pushToast]
  );

  const submitRating = useCallback(
    ({ bookingId, score, feedback }) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const result = submitRatingSvc(
        state,
        { bookingId, actorId: selectedMember.id, score, feedback },
        currentNow
      );
      if (!result.ok) {
        pushToast({
          title: 'Rating rejected',
          description: result.error,
          variant: 'error',
        });
        return result;
      }
      saveState(result.state);
      setState(result.state);
      pushToast({
        title: 'Rating submitted',
        description: `Saved ${result.rating.score}/5 rating for ${bookingId}.`,
        variant: 'success',
      });
      return result;
    },
    [state, selectedMember.id, pushToast]
  );

  const createOffer = useCallback(
    (input) => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      const result = createOfferSvc(
        state,
        { mentorId: selectedMember.id, input },
        currentNow
      );
      if (!result.ok) {
        pushToast({
          title: 'Could not publish offer',
          description: result.error,
          variant: 'error',
        });
        return result;
      }
      saveState(result.state);
      setState(result.state);
      pushToast({
        title: `Published ${result.offer.id}`,
        description: `${result.offer.title} (${result.offer.slots.length} slot${result.offer.slots.length === 1 ? '' : 's'}).`,
        variant: 'success',
      });
      return result;
    },
    [state, selectedMember.id, pushToast]
  );

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const value = {
    state,
    nowMs,
    selectedMember,
    selectedBalance,
    memberBalances,
    conservation,
    activeBookings,
    myBookings,
    myLedger,
    incomingMentorBookings,
    toasts,
    isTransitioning,
    darkMode,
    toggleDarkMode,
    pushToast,
    dismissToast,
    switchMember,
    resetDemo,
    bookSession,
    cancelBooking,
    completeBooking,
    submitRating,
    createOffer,
  };

  return <SkillSwapContext.Provider value={value}>{children}</SkillSwapContext.Provider>;
}

export function useSkillSwap() {
  const ctx = useContext(SkillSwapContext);
  if (!ctx) {
    throw new Error('useSkillSwap must be used within SkillSwapProvider');
  }
  return ctx;
}
