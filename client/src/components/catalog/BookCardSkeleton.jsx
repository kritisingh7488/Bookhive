import React from 'react';

export default function BookCardSkeleton() {
  return (
    <div className="clay-surface bg-cream-light/80 border border-pink-dusty/30 rounded-2xl p-4 flex flex-col h-full animate-pulse">
      {/* Cover Skeleton */}
      <div className="w-full aspect-[2/3] bg-pink-blush/40 rounded-xl mb-4" />

      {/* Badges Skeleton */}
      <div className="flex gap-2 mb-3">
        <div className="h-5 w-16 bg-pink-blush/60 rounded-full" />
        <div className="h-5 w-20 bg-pink-blush/50 rounded-full" />
      </div>

      {/* Title & Author Skeleton */}
      <div className="h-5 bg-pink-blush/70 rounded-md w-3/4 mb-2" />
      <div className="h-4 bg-pink-blush/40 rounded-md w-1/2 mb-4" />

      {/* Description preview */}
      <div className="space-y-1.5 flex-1 mb-4">
        <div className="h-3 bg-pink-blush/30 rounded w-full" />
        <div className="h-3 bg-pink-blush/30 rounded w-5/6" />
      </div>

      {/* Footer stats */}
      <div className="pt-3 border-t border-pink-dusty/25 flex items-center justify-between">
        <div className="h-4 w-12 bg-pink-blush/50 rounded" />
        <div className="h-4 w-16 bg-pink-blush/50 rounded" />
      </div>
    </div>
  );
}
