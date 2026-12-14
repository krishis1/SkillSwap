export const ROLL_NUMBER = '2601010009';

export const STORAGE_KEY = 'skillswap_state_v1';
export const THEME_STORAGE_KEY = 'skillswap_theme_v1';

export const INITIAL_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;

export const CANCELLATION_FULL_REFUND_HOURS = 2;
export const CANCELLATION_FULL_REFUND_MS = CANCELLATION_FULL_REFUND_HOURS * 60 * 60 * 1000;

export const MAX_OFFER_HORIZON_DAYS = 7;
export const MAX_OFFER_HORIZON_MS = MAX_OFFER_HORIZON_DAYS * 24 * 60 * 60 * 1000;

export const CATEGORIES = [
  'Engineering',
  'Design',
  'Data & AI',
  'Languages',
  'Music & Audio',
  'Career & Writing',
];

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export const DURATIONS = [30, 60];

export const MIN_COST = 1;
export const MAX_COST = 5;

export const BOOKING_STATUS = {
  BOOKED: 'Booked',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export const LEDGER_TYPES = {
  BOOKING: 'BOOKING',
  REFUND: 'REFUND',
  EARNING: 'EARNING',
};

export const VALIDATION_LIMITS = {
  TITLE_MIN: 3,
  TITLE_MAX: 80,
  DESCRIPTION_MAX: 280,
  FEEDBACK_MAX: 240,
  MAX_SLOTS_PER_OFFER: 20,
};
