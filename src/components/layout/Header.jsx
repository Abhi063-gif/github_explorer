import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Github, Menu, X, Sun, Moon, Key, Bookmark, GitCompare, Search } from 'lucide-react';
import { useBookmarks } from '../../context/BookmarkContext';
import { useCompare } from '../../context/CompareContext';
import { useRateLimit } from '../../context/RateLimitContext';

export const Header = ({ toggleSidebar, sidebarOpen, onOpenCommandPalette, darkMode, onToggleDark }) => {
  const location = useLocation();
  const { bookmarks } = useBookmarks();
  const { compareList } = useCompare();
  const { rateLimit, openTokenModal, hasToken } = useRateLimit();

  const navigation = [
    { name: 'Explore', href: '/', active: location.pathname === '/' },
    {
      name: 'Bookmarks',
      href: '/bookmarks',
      active: location.pathname === '/bookmarks',
      badge: bookmarks.length,
      icon: Bookmark,
    },
    {
      name: 'Compare',
      href: '/compare',
      active: location.pathname === '/compare',
      badge: compareList.length,
      icon: GitCompare,
    },
  ];

  const isLowQuota =
    rateLimit.remaining !== null && rateLimit.limit && rateLimit.remaining <= 10;

  return (
    <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-3">
          <div className="flex items-center gap-3">
            <button
              aria-label="Toggle sidebar"
              onClick={toggleSidebar}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="p-2 rounded-xl bg-gradient-to-br from-slate-900 to-indigo-700 dark:from-indigo-500 dark:to-violet-600 text-white shadow-sm group-hover:scale-105 transition-transform">
                <Github className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                  GitHub Explorer
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline mt-0.5">
                  Intelligence Suite
                </span>
              </div>
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navigation.map((item) => (
              <Link
                key={item.name}
                to={item.href}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
                }`}
              >
                <span>{item.name}</span>
                {item.badge > 0 && (
                  <span className="px-1.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-600 text-white leading-none">
                    {item.badge}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs text-slate-500 dark:text-slate-300 hover:border-indigo-400 transition-colors"
              title="Open Command Palette (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">Quick Jump</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded">
                Ctrl K
              </kbd>
            </button>

            <button
              onClick={openTokenModal}
              title="Configure GitHub API Token & View Quota"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                isLowQuota
                  ? 'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/50 dark:border-amber-800 dark:text-amber-300'
                  : hasToken
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {rateLimit.remaining !== null
                  ? `${rateLimit.remaining}/${rateLimit.limit}`
                  : hasToken
                  ? 'Token Active'
                  : 'API Quota'}
              </span>
            </button>

            <button
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={onToggleDark}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
