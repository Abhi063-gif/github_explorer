import React from 'react';
import { Link } from 'react-router-dom';
import { Star, GitFork, AlertCircle, ExternalLink, GitCompare, Clock } from 'lucide-react';
import { BookmarkButton } from './BookmarkButton';
import { useCompare } from '../../context/CompareContext';
import { formatNumber, formatLanguageColor } from '../../utils/formatters';
import { formatRelativeTime, getRepoHealth } from '../../utils/dateHelpers';

export const RepositoryCard = ({ repository, onClick, footerExtra = null }) => {
  const {
    name,
    description,
    stargazers_count,
    forks_count,
    open_issues_count,
    language,
    updated_at,
    owner,
    topics = [],
    license,
    html_url,
  } = repository;

  const { isInCompare, toggleCompare } = useCompare();
  const comparing = isInCompare(repository);
  const health = getRepoHealth(repository);

  const handleCompareClick = (e) => {
    e.stopPropagation();
    toggleCompare(repository);
  };

  return (
    <article
      onClick={() => onClick(repository)}
      className="group surface-card p-5 cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all duration-200 flex flex-col h-full"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={owner?.avatar_url}
            alt={owner?.login || name}
            loading="lazy"
            className="w-9 h-9 rounded-full ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <h3 className="font-semibold text-base text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
              {name}
            </h3>
            <Link
              to={`/user/${owner?.login}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline truncate inline-block max-w-full"
            >
              {owner?.login}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCompareClick}
            title={comparing ? 'Remove from comparison' : 'Add to comparison'}
            aria-label={comparing ? 'Remove from comparison' : 'Add to comparison'}
            className={`p-1.5 rounded-lg transition-colors ${
              comparing
                ? 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <GitCompare className="w-4 h-4" />
          </button>

          <BookmarkButton repository={repository} />

          <a
            href={html_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title="Open on GitHub"
            aria-label={`Open ${name} on GitHub`}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 mb-3 leading-relaxed">
        {description || 'No description provided for this repository.'}
      </p>

      {/* Topics */}
      {topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {topics.slice(0, 3).map((topic) => (
            <span
              key={topic}
              className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
            >
              {topic}
            </span>
          ))}
          {topics.length > 3 && (
            <span className="px-1.5 py-0.5 text-[11px] text-slate-400">
              +{topics.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Spacer */}
      <div className="mt-auto" />

      {/* Metrics row */}
      <div className="flex items-center flex-wrap gap-4 text-xs text-slate-600 dark:text-slate-400 mb-3">
        <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          {formatNumber(stargazers_count)}
        </span>
        <span className="inline-flex items-center gap-1">
          <GitFork className="w-3.5 h-3.5 text-slate-400" />
          {formatNumber(forks_count)}
        </span>
        <span className="inline-flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
          {formatNumber(open_issues_count)}
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <span
            title={health.description}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${health.badgeClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${health.dotClass}`} />
            {health.label}
          </span>
          {license?.spdx_id && license.spdx_id !== 'NOASSERTION' && (
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              {license.spdx_id}
            </span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5 min-w-0">
          {language ? (
            <>
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: formatLanguageColor(language) }}
              />
              <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                {language}
              </span>
            </>
          ) : (
            <span>Unspecified</span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 shrink-0">
          <Clock className="w-3 h-3" />
          Updated {formatRelativeTime(updated_at)}
        </span>
      </div>

      {footerExtra}
    </article>
  );
};
