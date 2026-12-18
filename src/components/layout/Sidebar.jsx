import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Compass,
  Bookmark,
  GitCompare,
  Flame,
  Cpu,
  LayoutTemplate,
  Terminal,
  Cloud,
  History,
  Key,
  X,
  Trash2,
} from 'lucide-react';
import { EXPLORE_PRESETS } from '../../utils/constants';
import { useBookmarks } from '../../context/BookmarkContext';
import { useCompare } from '../../context/CompareContext';
import { useRateLimit } from '../../context/RateLimitContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';

const PRESET_ICONS = {
  'trending-daily': Flame,
  'trending-weekly': Flame,
  'ai-agents': Cpu,
  'web-frameworks': LayoutTemplate,
  'systems-rust': Terminal,
  'devtools-cloud': Cloud,
};

export const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { bookmarks } = useBookmarks();
  const { compareList } = useCompare();
  const { rateLimit, openTokenModal, hasToken } = useRateLimit();
  const [recentSearches, setRecentSearches] = useLocalStorage('gh-explorer-recent', []);

  const nav = [
    { name: 'Explore', href: '/', icon: Compass },
    { name: 'Bookmarks', href: '/bookmarks', icon: Bookmark, badge: bookmarks.length },
    { name: 'Compare', href: '/compare', icon: GitCompare, badge: compareList.length },
  ];

  const handlePresetClick = (preset) => {
    const params = new URLSearchParams();
    params.set('preset', preset.id);
    navigate(`/?${params.toString()}`);
    onClose();
  };

  const handleRecentClick = (query) => {
    const params = new URLSearchParams();
    params.set('q', query);
    navigate(`/?${params.toString()}`);
    onClose();
  };

  const resetTimeText = rateLimit.resetAt
    ? new Date(rateLimit.resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:sticky lg:top-16 inset-y-0 left-0 w-72 lg:h-[calc(100vh-4rem)] shrink-0
        bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800
        z-50 lg:z-10 overflow-y-auto transform transition-transform duration-200 ease-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Mobile drawer header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-slate-800 lg:hidden">
          <span className="font-bold text-slate-900 dark:text-white">Navigation</span>
          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-6">
          {/* Primary Navigation */}
          <nav className="space-y-1">
            {nav.map(({ name, href, icon: Icon, badge }) => {
              const active = location.pathname === href;
              return (
                <Link
                  key={name}
                  to={href}
                  onClick={onClose}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {name}
                  </span>
                  {badge > 0 && (
                    <span
                      className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Curated Explore Presets */}
          <div>
            <h3 className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
              Discover Presets
            </h3>
            <div className="space-y-1">
              {EXPLORE_PRESETS.map((preset) => {
                const Icon = PRESET_ICONS[preset.id] || Flame;
                const isSelected =
                  location.pathname === '/' &&
                  new URLSearchParams(location.search).get('preset') === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handlePresetClick(preset)}
                    title={preset.description}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-left transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-medium'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-indigo-500" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Searches */}
          {recentSearches.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Recent Searches
                </h3>
                <button
                  onClick={() => setRecentSearches([])}
                  title="Clear recent searches"
                  className="text-slate-400 hover:text-rose-500 p-1 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1">
                {recentSearches.slice(0, 6).map((term) => (
                  <button
                    key={term}
                    onClick={() => handleRecentClick(term)}
                    className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                  >
                    <History className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span className="truncate">{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Live API Quota Widget */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                GitHub API Quota
              </span>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  hasToken
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                }`}
              >
                {hasToken ? 'Authenticated' : 'Public'}
              </span>
            </div>

            {rateLimit.limit ? (
              <div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-1">
                  <span>Remaining</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {rateLimit.remaining} / {rateLimit.limit}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((rateLimit.remaining / rateLimit.limit) * 100)
                      )}%`,
                    }}
                  />
                </div>
                {resetTimeText && (
                  <p className="text-[11px] text-slate-400 mt-1">Resets at {resetTimeText}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {hasToken ? '5,000 req/hr limit active' : '60 req/hr unauthenticated limit'}
              </p>
            )}

            <button
              onClick={openTokenModal}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Key className="w-3.5 h-3.5 text-indigo-500" />
              {hasToken ? 'Manage API Token' : 'Add Token (5,000/hr)'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
