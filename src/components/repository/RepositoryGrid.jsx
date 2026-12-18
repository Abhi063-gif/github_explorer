import React, { useRef, useEffect } from 'react';
import { RepositoryCard } from './RepositoryCard';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { SearchX } from 'lucide-react';

export const RepositoryGrid = ({
  repositories,
  loading,
  loadingMore,
  onRepositoryClick,
  onLoadMore,
  hasMore,
}) => {
  const sentinelRef = useRef(null);

  useEffect(() => {
    if (!hasMore || loading || loadingMore) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '300px' }
    );
    const node = sentinelRef.current;
    if (node) obs.observe(node);
    return () => {
      if (node) obs.unobserve(node);
      obs.disconnect();
    };
  }, [hasMore, loading, loadingMore, onLoadMore]);

  if (loading && !loadingMore) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="surface-card p-5 h-56 animate-pulse flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
              <div className="h-3 w-4/5 bg-slate-200 dark:bg-slate-800 rounded" />
            </div>
            <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!repositories.length) {
    return (
      <div className="surface-card py-16 px-6 text-center">
        <SearchX className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          No repositories matched
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Try broadening your keywords, clearing language or star filters, or switching to
          Trending mode.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {repositories.map((repo) => (
          <RepositoryCard
            key={repo.id}
            repository={repo}
            onClick={onRepositoryClick}
          />
        ))}
      </div>

      <div ref={sentinelRef} className="h-1" />

      {loadingMore && (
        <div className="flex justify-center py-4">
          <LoadingSpinner message="Loading more repositories..." />
        </div>
      )}

      {hasMore && !loadingMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            className="px-5 py-2.5 rounded-xl text-sm font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            Load more repositories
          </button>
        </div>
      )}
    </div>
  );
};
