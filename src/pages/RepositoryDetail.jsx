import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Star,
  GitFork,
  Eye,
  Copy,
  Check,
  ExternalLink,
  Users,
  AlertCircle,
  Code,
  ArrowLeft,
  BookOpen,
  Tag,
  Globe,
  GitCompare,
  BarChart3,
  Code2,
} from 'lucide-react';
import { githubAPI } from '../services/gitHubAPI';
import { StarsChart } from '../components/charts/StarsChart';
import { ContributionsChart } from '../components/charts/ContributionsChart';
import { IssuesChart } from '../components/charts/IssuesChart';
import { LanguageDistribution } from '../components/charts/LanguageDistribution';
import { CommitHeatmap } from '../components/charts/CommitHeatmap';
import { RepoScorecard } from '../components/charts/RepoScorecard';
import { CodeExplorer } from '../components/repository/CodeExplorer';
import { BookmarkButton } from '../components/repository/BookmarkButton';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useCompare } from '../context/CompareContext';
import { formatNumber, formatDate, formatBytes, formatLanguageColor } from '../utils/formatters';
import { formatRelativeTime, getRepoHealth } from '../utils/dateHelpers';
import { computeRepoScorecard } from '../utils/repoIntelligence';

export const RepositoryDetail = () => {
  const { owner, name } = useParams();
  const { isInCompare, toggleCompare } = useCompare();

  const [repository, setRepository] = useState(null);
  const [languages, setLanguages] = useState({});
  const [stats, setStats] = useState(null);
  const [readme, setReadme] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [copiedClone, setCopiedClone] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        const [repoData, langData, repoStats, readmeText] = await Promise.all([
          githubAPI.getRepository(owner, name, { signal: controller.signal }),
          githubAPI.getLanguages(owner, name, { signal: controller.signal }).catch(() => ({})),
          githubAPI.getRepositoryStats(owner, name, { signal: controller.signal }),
          githubAPI.getRepositoryReadme(owner, name, { signal: controller.signal }).catch(() => ''),
        ]);

        if (cancelled) return;
        setRepository(repoData);
        setLanguages(langData || {});
        setStats(repoStats);
        setReadme(readmeText || '');
      } catch (err) {
        if (!cancelled && err.name !== 'CanceledError' && err.code !== 'ERR_CANCELED') {
          setError(err.message || 'Failed to load repository details.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAll();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [owner, name]);

  const chartData = useMemo(() => {
    if (!repository || !stats) return null;

    // Real 26-week commit activity from GitHub /stats/commit_activity
    const recentWeeks = Array.isArray(stats.commitActivity)
      ? stats.commitActivity.slice(-26)
      : [];

    const commitActivityData = recentWeeks.length
      ? {
          labels: recentWeeks.map((w) =>
            new Date(w.week * 1000).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            })
          ),
          stars: recentWeeks.map((w) => w.total),
        }
      : null;

    const contributorsData = stats.contributors?.length
      ? {
          labels: stats.contributors.slice(0, 10).map((c) => c.login),
          contributions: stats.contributors.slice(0, 10).map((c) => c.contributions),
        }
      : null;

    const hasRealIssueCounts =
      stats.issueCounts?.open !== null && stats.issueCounts?.closed !== null;

    const issuesData = hasRealIssueCounts
      ? {
          open: stats.issueCounts.open,
          closed: stats.issueCounts.closed,
        }
      : {
          open: repository.open_issues_count || 0,
          closed: 0,
        };

    // Real byte-weighted language distribution from /languages
    const langEntries = Object.entries(languages || {}).sort((a, b) => b[1] - a[1]);
    const totalBytes = langEntries.reduce((sum, [, bytes]) => sum + bytes, 0);
    const topLangs = langEntries.slice(0, 7);
    const languageData =
      totalBytes > 0
        ? {
            languages: topLangs.map(([lang]) => lang),
            percentages: topLangs.map(([, bytes]) =>
              Math.max(1, Math.round((bytes / totalBytes) * 100))
            ),
          }
        : null;

    return {
      commitActivityData,
      contributorsData,
      issuesData,
      hasRealIssueCounts,
      languageData,
      langEntries,
      totalBytes,
    };
  }, [repository, stats, languages]);

  const scorecard = useMemo(
    () => computeRepoScorecard(repository, stats, readme),
    [repository, stats, readme]
  );

  const handleCopyClone = async () => {
    if (!repository?.clone_url) return;
    try {
      await navigator.clipboard.writeText(`git clone ${repository.clone_url}`);
      setCopiedClone(true);
      setTimeout(() => setCopiedClone(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  if (loading) {
    return <LoadingSpinner size="lg" message={`Loading ${owner}/${name}...`} />;
  }

  if (error) {
    return (
      <div className="surface-card p-10 text-center max-w-lg mx-auto my-8">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
          Could not load repository
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">{error}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  if (!repository) return null;

  const watchersCount = repository.subscribers_count ?? repository.watchers_count ?? 0;
  const comparing = isInCompare(repository);
  const health = getRepoHealth(repository);

  const tabs = [
    { id: 'overview', name: 'Overview & Scorecard', icon: Code },
    { id: 'code', name: 'Code & Dependencies', icon: Code2 },
    { id: 'analytics', name: 'Heatmap & Analytics', icon: BarChart3 },
    { id: 'readme', name: 'README', icon: BookOpen },
  ];

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="surface-card p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <img
              src={repository.owner?.avatar_url}
              alt={repository.owner?.login}
              className="w-14 h-14 rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
            />
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Explore
                </Link>
                <span className="text-slate-400">/</span>
                <Link
                  to={`/user/${repository.owner?.login}`}
                  className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:underline"
                >
                  {repository.owner?.login}
                </Link>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white break-words">
                  {repository.name}
                </h1>
                <span
                  title={health.description}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${health.badgeClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${health.dotClass}`} />
                  {health.label}
                </span>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                {repository.description || 'No description provided for this repository.'}
              </p>

              {repository.topics?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {repository.topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2.5 py-0.5 text-xs font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <BookmarkButton repository={repository} />

            <button
              type="button"
              onClick={() => toggleCompare(repository)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                comparing
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <GitCompare className="w-4 h-4" />
              {comparing ? 'In Compare' : 'Compare'}
            </button>

            <button
              type="button"
              onClick={handleCopyClone}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {copiedClone ? (
                <>
                  <Check className="w-4 h-4 text-emerald-500" />
                  Copied Clone CMD
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Clone
                </>
              )}
            </button>

            <a
              href={`https://github.dev/${repository.owner?.login}/${repository.name}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Open repository in VS Code on github.dev"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Code2 className="w-4 h-4 text-indigo-500" />
              github.dev
            </a>

            <a
              href={repository.html_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors shadow-sm"
            >
              <ExternalLink className="w-4 h-4" />
              View on GitHub
            </a>
          </div>
        </div>

        {/* Stat Tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              label: 'Stars',
              value: formatNumber(repository.stargazers_count),
              icon: Star,
              color: 'text-amber-500',
            },
            {
              label: 'Forks',
              value: formatNumber(repository.forks_count),
              icon: GitFork,
              color: 'text-indigo-500',
            },
            {
              label: 'Watchers',
              value: formatNumber(watchersCount),
              icon: Eye,
              color: 'text-emerald-500',
            },
            {
              label: 'Open Issues',
              value: formatNumber(repository.open_issues_count),
              icon: AlertCircle,
              color: 'text-rose-500',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 p-3.5 flex items-center gap-3"
              >
                <Icon className={`w-5 h-5 ${stat.color} shrink-0`} />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{stat.value}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs Container */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6">
          <nav className="flex gap-6 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 py-4 border-b-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                      : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <RepoScorecard scorecard={scorecard} />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Metadata */}
              <div className="space-y-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Repository Details
                </h3>
                <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {[
                    ['Primary Language', repository.language || 'Not specified'],
                    ['Repository Size', formatBytes(repository.size)],
                    ['License', repository.license?.name || 'No license specified'],
                    ['Default Branch', repository.default_branch],
                    ['Created', formatDate(repository.created_at)],
                    ['Last Push', formatRelativeTime(repository.pushed_at)],
                    ['Last Updated', formatDate(repository.updated_at)],
                  ].map(([label, value]) => (
                    <div key={label} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                      <dd className="font-medium text-slate-900 dark:text-white text-right">
                        {value}
                      </dd>
                    </div>
                  ))}
                  {repository.homepage && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Website</dt>
                      <dd className="text-right truncate max-w-[260px]">
                        <a
                          href={repository.homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{repository.homepage}</span>
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                {/* Language Bar */}
                {chartData?.langEntries?.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Codebase Languages
                    </h4>
                    <div className="h-2.5 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                      {chartData.langEntries.slice(0, 6).map(([lang, bytes]) => (
                        <div
                          key={lang}
                          title={`${lang}: ${((bytes / chartData.totalBytes) * 100).toFixed(1)}%`}
                          style={{
                            width: `${(bytes / chartData.totalBytes) * 100}%`,
                            backgroundColor: formatLanguageColor(lang),
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {chartData.langEntries.slice(0, 6).map(([lang, bytes]) => (
                        <span key={lang} className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: formatLanguageColor(lang) }}
                          />
                          <span className="font-medium">{lang}</span>
                          <span className="text-slate-400">
                            {((bytes / chartData.totalBytes) * 100).toFixed(1)}%
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Releases & Contributors */}
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <Tag className="w-4 h-4 text-indigo-500" />
                    Recent Releases
                  </h3>
                  {stats?.releases?.length > 0 ? (
                    <div className="space-y-2">
                      {stats.releases.map((rel) => (
                        <a
                          key={rel.id}
                          href={rel.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                              {rel.name || rel.tag_name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {rel.tag_name} • {formatRelativeTime(rel.published_at || rel.created_at)}
                            </p>
                          </div>
                          <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No published releases found.
                    </p>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-500" />
                    Top Contributors
                  </h3>
                  {stats?.contributors?.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {stats.contributors.slice(0, 8).map((c) => (
                        <a
                          key={c.id}
                          href={c.html_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`${c.login} (${c.contributions} commits)`}
                          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 hover:border-indigo-400 transition-colors"
                        >
                          <img
                            src={c.avatar_url}
                            alt={c.login}
                            className="w-6 h-6 rounded-full"
                          />
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {c.login}
                          </span>
                          <span className="text-[11px] text-slate-400">{c.contributions}</span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Contributor data unavailable.
                    </p>
                  )}
                </div>
              </div>
              </div>
            </div>
          )}

          {activeTab === 'code' && (
            <CodeExplorer
              owner={owner}
              repo={name}
              defaultBranch={repository.default_branch || 'main'}
            />
          )}

          {activeTab === 'analytics' && chartData && (
            <div className="space-y-6">
              <CommitHeatmap commitActivity={stats?.commitActivity} />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {chartData.commitActivityData ? (
                <StarsChart
                  data={chartData.commitActivityData}
                  title="Weekly Commit Activity (Last 26 Weeks)"
                  datasetLabel="Commits"
                />
              ) : (
                <div className="surface-card p-6 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400 text-center">
                  GitHub is computing commit activity statistics for this repository. Try refreshing
                  in a few seconds.
                </div>
              )}

              <IssuesChart
                data={chartData.issuesData}
                title={
                  chartData.hasRealIssueCounts
                    ? 'Open vs Closed Issues (Live Count)'
                    : 'Open Issues (Closed count unavailable)'
                }
              />

              {chartData.contributorsData && (
                <ContributionsChart
                  data={chartData.contributorsData}
                  title="Top 10 Contributors (Commits)"
                />
              )}

              {chartData.languageData && (
                <LanguageDistribution
                  data={chartData.languageData}
                  title="Language Composition (% by Bytes)"
                />
              )}
              </div>
            </div>
          )}

          {activeTab === 'readme' && (
            <div>
              {readme ? (
                <div className="rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 overflow-x-auto text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      h1: ({ children }) => (
                        <h1 className="text-2xl font-bold text-slate-900 dark:text-white pb-2 mb-4 border-b border-slate-200 dark:border-slate-800">
                          {children}
                        </h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-5 mb-2">
                          {children}
                        </h3>
                      ),
                      p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
                      ul: ({ children }) => (
                        <ul className="list-disc pl-6 mb-3 space-y-1">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="list-decimal pl-6 mb-3 space-y-1">{children}</ol>
                      ),
                      a: ({ href, children }) => {
                        const resolved =
                          href && !href.startsWith('http') && !href.startsWith('#')
                            ? `https://github.com/${owner}/${name}/blob/${repository.default_branch || 'main'}/${href.replace(/^\.?\//, '')}`
                            : href;
                        return (
                          <a
                            href={resolved}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            {children}
                          </a>
                        );
                      },
                      img: ({ src, alt }) => {
                        const resolved =
                          src && !src.startsWith('http')
                            ? `https://raw.githubusercontent.com/${owner}/${name}/${repository.default_branch || 'main'}/${src.replace(/^\.?\//, '')}`
                            : src;
                        return (
                          <img
                            src={resolved}
                            alt={alt || ''}
                            className="max-w-full rounded-lg my-2 inline-block"
                          />
                        );
                      },
                      code: ({ inline, className, children }) =>
                        inline ? (
                          <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-xs text-indigo-600 dark:text-indigo-300">
                            {children}
                          </code>
                        ) : (
                          <code className={`font-mono text-xs ${className || ''}`}>{children}</code>
                        ),
                      pre: ({ children }) => (
                        <pre className="p-4 rounded-xl bg-slate-900 text-slate-100 overflow-x-auto my-3 text-xs">
                          {children}
                        </pre>
                      ),
                      blockquote: ({ children }) => (
                        <blockquote className="border-l-4 border-indigo-500 pl-4 italic text-slate-500 dark:text-slate-400 my-3">
                          {children}
                        </blockquote>
                      ),
                      table: ({ children }) => (
                        <div className="overflow-x-auto my-4">
                          <table className="w-full text-left border-collapse border border-slate-200 dark:border-slate-800 text-xs">
                            {children}
                          </table>
                        </div>
                      ),
                      th: ({ children }) => (
                        <th className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-semibold">
                          {children}
                        </th>
                      ),
                      td: ({ children }) => (
                        <td className="p-2.5 border border-slate-200 dark:border-slate-800">
                          {children}
                        </td>
                      ),
                    }}
                  >
                    {readme}
                  </ReactMarkdown>
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No README file found for this repository.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
