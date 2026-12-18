import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Compass,
  Bookmark,
  GitCompare,
  Key,
  User,
  FolderGit2,
  Flame,
  Moon,
  CornerDownLeft,
  X,
} from 'lucide-react';
import { useBookmarks } from '../../context/BookmarkContext';
import { useRateLimit } from '../../context/RateLimitContext';
import { EXPLORE_PRESETS } from '../../utils/constants';

export const CommandPalette = ({ isOpen, onClose, onToggleDark }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const { bookmarks } = useBookmarks();
  const { openTokenModal } = useRateLimit();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const commands = useMemo(() => {
    const trimmed = query.trim();
    const items = [];

    // Direct owner/repo jump
    if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(trimmed)) {
      items.push({
        id: `jump-repo-${trimmed}`,
        group: 'Direct Jump',
        label: `Open repository ${trimmed}`,
        sublabel: 'View architecture, heatmap, scorecard & code',
        icon: FolderGit2,
        action: () => navigate(`/repo/${trimmed}`),
      });
    }

    // Direct @username jump
    if (/^@[a-zA-Z0-9-]+$/.test(trimmed)) {
      const user = trimmed.slice(1);
      items.push({
        id: `jump-user-${user}`,
        group: 'Direct Jump',
        label: `Open developer profile @${user}`,
        sublabel: 'View Language DNA, activity & top repos',
        icon: User,
        action: () => navigate(`/user/${user}`),
      });
    }

    // Search fallback
    if (trimmed && !trimmed.startsWith('@')) {
      items.push({
        id: `search-${trimmed}`,
        group: 'Search GitHub',
        label: `Search repositories for "${trimmed}"`,
        sublabel: 'Explore matching repositories on Dashboard',
        icon: Search,
        action: () => navigate(`/?q=${encodeURIComponent(trimmed)}`),
      });
    }

    const staticNav = [
      {
        id: 'nav-explore',
        group: 'Navigation',
        label: 'Explore Dashboard',
        sublabel: 'Search, filter & analyze repositories',
        icon: Compass,
        action: () => navigate('/'),
      },
      {
        id: 'nav-bookmarks',
        group: 'Navigation',
        label: `Saved Bookmarks (${bookmarks.length})`,
        sublabel: 'Organize saved repos with tags & notes',
        icon: Bookmark,
        action: () => navigate('/bookmarks'),
      },
      {
        id: 'nav-compare',
        group: 'Navigation',
        label: 'Compare & Tech Showdowns',
        sublabel: 'Side-by-side radar & metrics comparison',
        icon: GitCompare,
        action: () => navigate('/compare'),
      },
      {
        id: 'action-token',
        group: 'Actions',
        label: 'Configure GitHub API Token',
        sublabel: 'Boost API limit to 5,000 req/hr',
        icon: Key,
        action: () => openTokenModal(),
      },
      {
        id: 'action-theme',
        group: 'Actions',
        label: 'Toggle Dark / Light Theme',
        sublabel: 'Switch color appearance',
        icon: Moon,
        action: () => onToggleDark(),
      },
    ];

    const presetItems = EXPLORE_PRESETS.map((p) => ({
      id: `preset-${p.id}`,
      group: 'Explore Presets',
      label: p.label,
      sublabel: p.description,
      icon: Flame,
      action: () => navigate(`/?preset=${p.id}`),
    }));

    const bookmarkItems = bookmarks.slice(0, 6).map((b) => ({
      id: `bm-${b.id}`,
      group: 'Bookmarked Repositories',
      label: b.full_name,
      sublabel: b.description || 'Open repository intelligence',
      icon: Bookmark,
      action: () => navigate(`/repo/${b.owner.login}/${b.name}`),
    }));

    const pool = [...staticNav, ...presetItems, ...bookmarkItems];
    const lower = trimmed.toLowerCase();
    const filtered = lower
      ? pool.filter(
          (item) =>
            item.label.toLowerCase().includes(lower) ||
            item.sublabel.toLowerCase().includes(lower)
        )
      : pool;

    return [...items, ...filtered].slice(0, 12);
  }, [query, bookmarks, navigate, openTokenModal, onToggleDark]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const runCommand = (item) => {
    if (!item) return;
    item.action();
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (commands.length ? (i + 1) % commands.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) =>
        commands.length ? (i - 1 + commands.length) % commands.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(commands[selectedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-indigo-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to owner/repo, @username, or search commands..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {commands.length === 0 ? (
            <p className="text-center py-8 text-sm text-slate-400">No matching commands</p>
          ) : (
            commands.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => runCommand(item)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-white' : 'text-indigo-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.label}</p>
                      <p
                        className={`text-xs truncate ${
                          active ? 'text-indigo-100' : 'text-slate-400'
                        }`}
                      >
                        {item.sublabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.group}
                    </span>
                    {active && <CornerDownLeft className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span>Tip: Type <code className="font-mono text-indigo-500">facebook/react</code> or <code className="font-mono text-indigo-500">@torvalds</code></span>
          <span>↑↓ Navigate • ↵ Select • Esc Close</span>
        </div>
      </div>
    </div>
  );
};
