import {
  BrainCircuit,
  Code2,
  FileText,
  Languages,
  Music2,
  Palette,
  Sparkles,
} from 'lucide-react';

const CATEGORY_META = {
  Engineering: {
    Icon: Code2,
    accentBar: 'from-indigo-500 to-emerald-500 dark:from-violet-500 dark:to-emerald-400',
    iconBox:
      'bg-indigo-50 text-indigo-600 ring-indigo-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
    pill:
      'bg-indigo-50/80 text-indigo-700 border-indigo-200/70 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
  },
  Design: {
    Icon: Palette,
    accentBar: 'from-violet-500 to-fuchsia-500 dark:from-violet-400 dark:to-pink-400',
    iconBox:
      'bg-violet-50 text-violet-600 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-500/30',
    pill:
      'bg-violet-50/80 text-violet-700 border-violet-200/70 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
  },
  'Data & AI': {
    Icon: BrainCircuit,
    accentBar: 'from-emerald-500 to-teal-500 dark:from-emerald-400 dark:to-cyan-400',
    iconBox:
      'bg-emerald-50 text-emerald-600 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30',
    pill:
      'bg-emerald-50/80 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  },
  Languages: {
    Icon: Languages,
    accentBar: 'from-sky-500 to-indigo-500 dark:from-sky-400 dark:to-violet-400',
    iconBox:
      'bg-sky-50 text-sky-600 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30',
    pill:
      'bg-sky-50/80 text-sky-700 border-sky-200/70 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
  },
  'Music & Audio': {
    Icon: Music2,
    accentBar: 'from-amber-500 to-rose-500 dark:from-amber-400 dark:to-rose-400',
    iconBox:
      'bg-amber-50 text-amber-600 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30',
    pill:
      'bg-amber-50/80 text-amber-700 border-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  'Career & Writing': {
    Icon: FileText,
    accentBar: 'from-teal-500 to-emerald-500 dark:from-teal-400 dark:to-emerald-400',
    iconBox:
      'bg-teal-50 text-teal-600 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30',
    pill:
      'bg-teal-50/80 text-teal-700 border-teal-200/70 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/70',
  },
};

const DEFAULT_META = {
  Icon: Sparkles,
  accentBar: 'from-indigo-500 to-emerald-500',
  iconBox: 'bg-zinc-100 text-zinc-700 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700',
  pill: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
};

export function getCategoryTheme(category) {
  return CATEGORY_META[category] || DEFAULT_META;
}

const AVATAR_GRADIENTS = {
  emerald: 'from-emerald-500 to-teal-600 text-white',
  sky: 'from-indigo-500 to-sky-500 text-white',
  violet: 'from-violet-600 to-indigo-600 text-white',
  amber: 'from-amber-500 to-orange-500 text-white',
  teal: 'from-teal-500 to-emerald-600 text-white',
};

export function getAvatarGradient(accent) {
  return AVATAR_GRADIENTS[accent] || 'from-indigo-600 to-emerald-500 text-white';
}
