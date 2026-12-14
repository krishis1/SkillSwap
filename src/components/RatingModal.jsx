import React, { useEffect, useState } from 'react';
import { AlertCircle, Star, X } from 'lucide-react';
import { VALIDATION_LIMITS } from '../data/constants.js';

export default function RatingModal({ booking, onSubmit, onClose }) {
  const [score, setScore] = useState(5);
  const [hoverScore, setHoverScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setScore(5);
    setHoverScore(0);
    setFeedback('');
    setErrorMsg('');
    setIsSubmitting(false);
  }, [booking?.id]);

  useEffect(() => {
    if (!booking) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [booking, onClose]);

  if (!booking) return null;

  const displayScore = hoverScore || score;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg('');
    setIsSubmitting(true);
    const result = onSubmit({ bookingId: booking.id, score, feedback });
    setIsSubmitting(false);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200/90 bg-white p-6 shadow-2xl animate-modal-in dark:border-zinc-800 dark:bg-[#18181B]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="rating-modal-title" className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Rate Completed Session
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {booking.offerTitle} with {booking.mentorName} ({booking.id})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rating modal"
            className="rounded-xl p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Integer Rating (1 to 5 stars)
            </span>
            <div
              className="mt-2 flex items-center gap-2"
              role="radiogroup"
              aria-label="Session star rating"
              onMouseLeave={() => setHoverScore(0)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= displayScore;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={score === star}
                    aria-label={`Rate ${star} out of 5 stars`}
                    onMouseEnter={() => setHoverScore(star)}
                    onClick={() => setScore(star)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all duration-150 active:scale-95 ${
                      active
                        ? 'border-amber-300 bg-amber-50 text-amber-500 shadow-2xs dark:border-amber-500/40 dark:bg-amber-500/15'
                        : 'border-zinc-200 bg-white text-zinc-300 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-600'
                    }`}
                  >
                    <Star className={`h-5 w-5 transition-transform ${active ? 'fill-amber-400 scale-105' : ''}`} aria-hidden="true" />
                  </button>
                );
              })}
              <span className="ml-2 font-mono-code text-sm font-bold text-zinc-800 dark:text-zinc-200">
                {score} / 5
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="rating-feedback"
              className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
            >
              Optional Note ({feedback.length}/{VALIDATION_LIMITS.FEEDBACK_MAX})
            </label>
            <textarea
              id="rating-feedback"
              rows={3}
              maxLength={VALIDATION_LIMITS.FEEDBACK_MAX}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Share what helped most during this session..."
              className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/60 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-violet-500 dark:focus:ring-violet-500/20"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-50"
            >
              Submit Rating
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
