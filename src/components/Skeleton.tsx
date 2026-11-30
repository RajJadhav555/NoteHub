import React from "react";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`skeleton-shimmer rounded-lg ${className}`} aria-hidden="true" />;
}

export function DashboardRecentNoteSkeleton() {
  return (
    <div className="bg-white dark:bg-stone-900 rounded-xl p-4 border border-stone-200/70 dark:border-stone-800/80 flex gap-4">
      <SkeletonBlock className="w-20 h-24 rounded-lg flex-shrink-0" />
      <div className="flex-1 min-w-0 space-y-2.5 py-1">
        <SkeletonBlock className="h-4 w-3/4" />
        <SkeletonBlock className="h-3 w-1/2" />
        <SkeletonBlock className="h-3 w-1/3" />
        <div className="flex gap-3 pt-1">
          <SkeletonBlock className="h-3 w-10" />
          <SkeletonBlock className="h-3 w-10" />
        </div>
      </div>
    </div>
  );
}

export function LeaderboardRowSkeleton() {
  return (
    <div className="p-4 flex items-center gap-4 border-b border-stone-100 dark:border-stone-800/80 last:border-0">
      <SkeletonBlock className="w-8 h-8 rounded-full flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <SkeletonBlock className="h-3.5 w-32" />
        <SkeletonBlock className="h-3 w-16" />
      </div>
      <SkeletonBlock className="h-4 w-12 rounded-md" />
    </div>
  );
}

export function NoteCardSkeleton() {
  return (
    <div className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200/70 dark:border-stone-800/80 overflow-hidden flex flex-col">
      <SkeletonBlock className="h-40 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <SkeletonBlock className="h-4 w-4/5" />
        <SkeletonBlock className="h-3 w-1/2" />
        <div className="flex justify-between items-center pt-2">
          <SkeletonBlock className="h-6 w-20 rounded-full" />
          <SkeletonBlock className="h-6 w-16 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function PageSuspenseFallback() {
  return (
    <div className="pt-24 pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6" aria-busy="true" aria-label="Loading workspace">
      <div className="bg-white dark:bg-stone-900 rounded-2xl p-6 border border-stone-200/70 dark:border-stone-800/80 space-y-3">
        <SkeletonBlock className="h-7 w-64" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <NoteCardSkeleton />
        <NoteCardSkeleton />
        <NoteCardSkeleton />
      </div>
    </div>
  );
}
