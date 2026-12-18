import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Flame,
  SlidersHorizontal,
  BarChart3,
  Star,
  Code2,
  Layers,
  Sparkles,
  RefreshCw,
  Key,
  AlertTriangle,
} from 'lucide-react';
import { SearchBar } from '../components/filters/SearchBar';
import { LanguageFilter } from '../components/filters/LanguageFilter';
import { SortControls } from '../components/filters/SortControls';
import { DateRangeFilter } from '../components/filters/DateRangeFilter';
import { RepositoryGrid } from '../components/repository/RepositoryGrid';
import { StarsChart } from '../components/charts/StarsChart';
import { LanguageDistribution } from '../components/charts/LanguageDistribution';
import { useGitHubAPI } from '../hooks/useGitHubAPI';
import { useDebounce } from '../hooks/useDebounce';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useRateLimit } from '../context/RateLimitContext';
import {
  EXPLORE_PRESETS,
  MIN_STARS_OPTIONS,
  QUICK_TOPICS,
  TIME_RANGES,
} from '../utils/constants';
import { formatNumber } from '../utils/formatters';

export const Dashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openTokenModal } = useRateLimit();
  const [, setRecentSearches] = useLocalStorage('gh-explorer-recent', []);

  const [mode, setMode] = useState('search'); // 'search' | 'trending'
  const [searchQuery, setSearchQuery] = useState('react');
  const [language, setLanguage] = useState('');
  const [sortBy, setSortBy] = useState('stars');
  const [sortOrder, setSortOrder] = useState('desc');
  const [since, setSince] = useState('weekly');
  const [minStars, setMinStars] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showCharts, setShowCharts] = useState(true);

  const debouncedQuery = useDebounce(searchQuery, 450);

  const {
    repositories,
    loading,
    loadingMore,
    error,
    errorCode,
    pagination,
    searchRepositories,
    fetchTrending,
    loadMore,
  } = useGitHubAPI();

  // Sync URL query params (?preset=... or ?q=...)
  useEffect(() => {
    const presetId = searchParams.get('preset');
    const urlQuery = searchParams.get('q');

    if (presetId) {
      const preset = EXPLORE_PRESETS.find((p) => p.id === presetId);
      if (preset) {
        if (preset.mode === 'trending') {
          setMode('trending');
          setSince(preset.since || 'weekly');
          setLanguage(preset.language || '');
        } else {
          setMode('search');
          setSearchQuery(preset.query || 'react');
          setLanguage(preset.language || '');
          setMinStars(preset.minStars || '');
          setSortBy('stars');
          setSortOrder('desc');
        }
      }
    } else if (urlQuery) {
      setMode('search');
      setSearchQuery(urlQuery);
    }
  }, [searchParams]);

  // Build final GitHub search query string
  const effectiveSearchQuery = useMemo(() => {
    const parts = [];
    if (debouncedQuery.trim()) parts.push(debouncedQuery.trim());
    if (language) parts.push(`language:${language}`);
    if (minStars) parts.push(`stars:>=${minStars}`);
    if (startDate && endDate) {
      parts.push(`created:${startDate}..${endDate}`);
    } else if (startDate) {
      parts.push(`created:>=${startDate}`);
    } else if (endDate) {
      parts.push(`created:<=${endDate}`);
    }
    return parts.join(' ');
  }, [debouncedQuery, language, minStars, startDate, endDate]);

  // Trigger fetch on mode / filter changes
  useEffect(() => {
    if (mode === 'trending') {
      fetchTrending({ language, since });
    } else if (effectiveSearchQuery) {
      searchRepositories(effectiveSearchQuery, { sort: sortBy, order: sortOrder });
    }
  }, [mode, language, since, effectiveSearchQuery, sortBy, sortOrder, fetchTrending, searchRepositories]);

  const recordRecentSearch = useCallback(
    (term) => {
      const clean = (term || '').trim();
      if (!clean || clean.length < 2) return;
      setRecentSearches((prev) => {
        const next = [clean, ...prev.filter((t) => t !== clean)].slice(0, 8);
        return next;
      });
    },
    [setRecentSearches]
  );

  const handleSearchChange = (val) => {
    setMode('search');
    setSearchQuery(val);
    if (searchParams.has('preset') || searchParams.has('q')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleTopicClick = (topicQuery) => {
    setMode('search');
    setSearchQuery(topicQuery);
    setSearchParams({}, { replace: true });
    recordRecentSearch(topicQuery);
  };

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    if (searchParams.has('preset') || searchParams.has('q')) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleRetry = () => {
    if (mode === 'trending') {
      fetchTrending({ language, since, forceRefresh: true });
    } else {
      searchRepositories(effectiveSearchQuery, {
        sort: sortBy,
        order: sortOrder,
        forceRefresh: true,
      });
    }
  };

  const handleLoadMore = useCallback(() => {
    if (mode === 'trending') {
      loadMore({ mode: 'trending', language, since });
    } else {
      loadMore({ mode: 'search', query: effectiveSearchQuery, sort: sortBy, order: sortOrder });
    }
  }, [mode, language, since, effectiveSearchQuery, sortBy, sortOrder, loadMore]);

  const handleRepoClick = (repo) => {
    navigate(`/repo/${repo.owner.login}/${repo.name}`);
  };

  // Aggregate real stats and chart data from loaded repositories
  const analytics = useMemo(() => {
    if (!repositories.length) {
      return {
        avgStars: 0,
        topLanguage: '—',
        starsData: null,
        languageData: null,
      };
    }

    const totalStars = repositories.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const avgStars = Math.round(totalStars / repositories.length);

    const top10 = [...repositories]
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 10);

    const starsData = {
      labels: top10.map((r) => (r.name.length > 14 ? `${r.name.slice(0, 14)}…` : r.name)),
      stars: top10.map((r) => r.stargazers_count),
    };

    const langCounts = {};
    repositories.forEach((r) => {
      if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    });

    const sortedLangs = Object.keys(langCounts)
      .sort((a, b) => langCounts[b] - langCounts[a])
      .slice(0, 6);

    const topLanguage = sortedLangs[0] || '—';
    const langTotal = sortedLangs.reduce((sum, l) => sum + langCounts[l], 0);

    const languageData = sortedLangs.length
      ? {
          languages: sortedLangs,
          percentages: sortedLangs.map((l) => Math.round((langCounts[l] / langTotal) * 100)),
        }
      : null;

    return { avgStars, topLanguage, starsData, languageData };
  }, [repositories]);

  return (
    <div className="space-y-6">
      {/* Hero / Control Panel */}
      <section className="surface-card p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Discover Open Source
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Explore GitHub repositories, inspect real contributor &amp; commit analytics, and
              compare projects side-by-side.
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
            <button
              type="button"
              onClick={() => handleModeSwitch('search')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                mode === 'search'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Search className="w-4 h-4" />
              Search
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('trending')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                mode === 'trending'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Flame className="w-4 h-4" />
              Trending
            </button>
          </div>
        </div>

        {/* Search / Filter Bar */}
        {mode === 'search' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-6">
                <SearchBar
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onSubmit={recordRecentSearch}
                  enableShortcut
                />
              </div>
              <div className="lg:col-span-3">
                <LanguageFilter value={language} onChange={setLanguage} />
              </div>
              <div className="lg:col-span-3">
                <SortControls
                  sortBy={sortBy}
                  sortOrder={sortOrder}
                  onSortChange={setSortBy}
                  onOrderChange={setSortOrder}
                />
              </div>
            </div>

            {/* Quick topic pills + Advanced toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center flex-wrap gap-1.5">
                <span className="text-xs font-medium text-slate-400 mr-1">Popular:</span>
                {QUICK_TOPICS.map((topic) => (
                  <button
                    type="button"
                    key={topic.label}
                    onClick={() => handleTopicClick(topic.query)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      searchQuery === topic.query
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300'
                    }`}
                  >
                    {topic.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    showFilters || minStars || startDate || endDate
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Filters
                </button>
                <button
                  type="button"
                  onClick={() => setShowCharts((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                    showCharts
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Charts
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Minimum Stars
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {MIN_STARS_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.value || 'any'}
                        onClick={() => setMinStars(opt.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                          minStars === opt.value
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <DateRangeFilter
                  startDate={startDate}
                  endDate={endDate}
                  onStartDateChange={setStartDate}
                  onEndDateChange={setEndDate}
                />
              </div>
            )}
          </div>
        ) : (
          /* Trending Controls */
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Timeframe:
              </span>
              {TIME_RANGES.map((range) => (
                <button
                  type="button"
                  key={range.value}
                  onClick={() => setSince(range.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    since === range.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="w-44">
                <LanguageFilter value={language} onChange={setLanguage} />
              </div>
              <button
                type="button"
                onClick={() => setShowCharts((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium border transition-colors ${
                  showCharts
                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/50 dark:border-indigo-800 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Charts
              </button>
            </div>
          </div>
        )}
      </section>

      {/* KPI Summary Bar */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Matching Repositories',
            value: formatNumber(pagination.totalCount),
            icon: Layers,
            tint: 'text-indigo-600 bg-indigo-50 dark:text-indigo-400 dark:bg-indigo-950/60',
          },
          {
            label: 'Loaded Results',
            value: repositories.length.toLocaleString(),
            icon: Sparkles,
            tint: 'text-cyan-600 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-950/60',
          },
          {
            label: 'Avg Stars (Loaded)',
            value: formatNumber(analytics.avgStars),
            icon: Star,
            tint: 'text-amber-600 bg-amber-50 dark:text-amber-400 dark:bg-amber-950/60',
          },
          {
            label: 'Top Language',
            value: analytics.topLanguage,
            icon: Code2,
            tint: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/60',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="surface-card p-4 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {item.label}
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                  {item.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl shrink-0 ${item.tint}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </section>

      {/* Error Display */}
      {error && (
        <div className="surface-card border-rose-200 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {(errorCode === 'RATE_LIMIT' || errorCode === 'UNAUTHORIZED') && (
              <button
                type="button"
                onClick={openTokenModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Key className="w-3.5 h-3.5" />
                API Settings
              </button>
            )}
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Charts Section */}
      {showCharts && analytics.starsData && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <StarsChart
            data={analytics.starsData}
            title="Top Repositories by Stars (Current Results)"
          />
          {analytics.languageData && (
            <LanguageDistribution
              data={analytics.languageData}
              title="Language Breakdown (Loaded Results)"
            />
          )}
        </section>
      )}

      {/* Repository Grid */}
      <RepositoryGrid
        repositories={repositories}
        loading={loading}
        loadingMore={loadingMore}
        onRepositoryClick={handleRepoClick}
        onLoadMore={handleLoadMore}
        hasMore={pagination.hasMore}
      />
    </div>
  );
};
