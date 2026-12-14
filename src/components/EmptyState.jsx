import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action = null }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white/90 px-6 py-12 text-center dark:border-zinc-800 dark:bg-[#18181B]/70">
      {Icon && (
        <span className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-violet-400 dark:ring-zinc-800">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      )}
      <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
