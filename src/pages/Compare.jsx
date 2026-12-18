import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import {
  GitCompare,
  X,
  ExternalLink,
  ArrowLeft,
  Trash2,
  Copy,
  Check,
  Trophy,
  Plus,
  Swords,
  AlertCircle,
} from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { githubAPI } from '../services/gitHubAPI';
import { formatNumber, formatDate, formatBytes, formatLanguageColor } from '../utils/formatters';
import { formatRelativeTime, getRepoHealth } from '../utils/dateHelpers';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const TECH_SHOWDOWNS = [
  {
    id: 'ui-frameworks',
    title: 'React vs Vue vs Svelte',
    subtitle: 'Modern frontend UI runtimes',
    repos: ['facebook/react', 'vuejs/core', 'sveltejs/svelte'],
  },
  {
    id: 'meta-frameworks',
    title: 'Next.js vs Astro vs React Router',
    subtitle: 'Full-stack & web app frameworks',
    repos: ['vercel/next.js', 'withastro/astro', 'remix-run/react-router'],
  },
  {
    id: 'bundlers',
    title: 'Vite vs Webpack vs esbuild',
    subtitle: 'JavaScript build & bundler tooling',
    repos: ['vitejs/vite', 'webpack/webpack', 'evanw/esbuild'],
  },
  {
    id: 'js-runtimes',
    title: 'Bun vs Deno vs Node.js',
    subtitle: 'Server-side JavaScript runtimes',
    repos: ['oven-sh/bun', 'denoland/deno', 'nodejs/node'],
  },
];

const SERIES_COLORS = [
  { border: 'rgb(99, 102, 241)', bg: 'rgba(99, 102, 241, 0.22)' },
  { border: 'rgb(16, 185, 129)', bg: 'rgba(16, 185, 129, 0.22)' },
  { border: 'rgb(245, 158, 11)', bg: 'rgba(245, 158, 11, 0.22)' },
];

export const Compare = () => {
  const { compareList, removeCompare, clearCompare, setCompareRepos, toggleCompare } = useCompare();
  const [copiedMd, setCopiedMd] = useState(false);
  const [repoInput, setRepoInput] = useState('');
  const [loadingShowdown, setLoadingShowdown] = useState('');
  const [addingRepo, setAddingRepo] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLoadShowdown = async (showdown) => {
    setLoadingShowdown(showdown.id);
    setErrorMsg('');
    try {
      const fetched = await Promise.all(
        showdown.repos.map((full) => {
          const [owner, name] = full.split('/');
          return githubAPI.getRepository(owner, name);
        })
      );
      setCompareRepos(fetched);
    } catch (err) {
      setErrorMsg(err.message || 'Could not load showdown repositories.');
    } finally {
      setLoadingShowdown('');
    }
  };

  const handleAddBySlug = async (e) => {
    e.preventDefault();
    const cleaned = repoInput.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, '');
    const parts = cleaned.split('/');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      setErrorMsg('Enter a valid repository as owner/repo (e.g. tailwindlabs/tailwindcss).');
      return;
    }
    setAddingRepo(true);
    setErrorMsg('');
    try {
      const repo = await githubAPI.getRepository(parts[0], parts[1]);
      if (!compareList.some((r) => r.id === repo.id)) {
        toggleCompare(repo);
      }
      setRepoInput('');
    } catch (err) {
      setErrorMsg(err.message || `Could not find ${cleaned}.`);
    } finally {
      setAddingRepo(false);
    }
  };

  const winners = useMemo(() => {
    if (compareList.length < 2) return {};
    const maxStars = [...compareList].sort((a, b) => b.stargazers_count - a.stargazers_count)[0]?.id;
    const maxForks = [...compareList].sort((a, b) => b.forks_count - a.forks_count)[0]?.id;
    const freshest = [...compareList].sort(
      (a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0)
    )[0]?.id;
    return { maxStars, maxForks, freshest };
  }, [compareList]);

  const barData = useMemo(() => {
    return {
      labels: compareList.map((r) => r.name),
      datasets: [
        {
          label: 'Stars',
          data: compareList.map((r) => r.stargazers_count || 0),
          backgroundColor: 'rgba(99, 102, 241, 0.85)',
          borderRadius: 6,
        },
        {
          label: 'Forks',
          data: compareList.map((r) => r.forks_count || 0),
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderRadius: 6,
        },
        {
          label: 'Open Issues',
          data: compareList.map((r) => r.open_issues_count || 0),
          backgroundColor: 'rgba(245, 158, 11, 0.85)',
          borderRadius: 6,
        },
      ],
    };
  }, [compareList]);

  const radarData = useMemo(() => {
    if (compareList.length === 0) return null;
    const maxStars = Math.max(1, ...compareList.map((r) => r.stargazers_count || 0));
    const maxForks = Math.max(1, ...compareList.map((r) => r.forks_count || 0));
    const maxWatchers = Math.max(1, ...compareList.map((r) => r.subscribers_count || r.stargazers_count || 0));

    const getMomentum = (r) => {
      const days = r.pushed_at ? Math.max(0, (Date.now() - new Date(r.pushed_at).getTime()) / 86400000) : 365;
      return Math.max(10, Math.round(100 - Math.min(90, days * 0.4)));
    };

    const getDocsScore = (r) => {
      let s = 20;
      if (r.license?.spdx_id && r.license.spdx_id !== 'NOASSERTION') s += 30;
      if (r.homepage) s += 20;
      if (r.description) s += 15;
      if ((r.topics || []).length >= 3) s += 15;
      return s;
    };

    return {
      labels: ['Stars', 'Forks', 'Watchers', 'Freshness', 'Docs & License'],
      datasets: compareList.map((r, i) => {
        const c = SERIES_COLORS[i % SERIES_COLORS.length];
        return {
          label: r.name,
          data: [
            Math.round(((r.stargazers_count || 0) / maxStars) * 100),
            Math.round(((r.forks_count || 0) / maxForks) * 100),
            Math.round(((r.subscribers_count || r.stargazers_count || 0) / maxWatchers) * 100),
            getMomentum(r),
            getDocsScore(r),
          ],
          backgroundColor: c.bg,
          borderColor: c.border,
          pointBackgroundColor: c.border,
          borderWidth: 2,
        };
      }),
    };
  }, [compareList]);

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#94a3b8', usePointStyle: true, pointStyle: 'circle' },
      },
      title: {
        display: true,
        text: 'Absolute Metrics Comparison',
        color: '#94a3b8',
        font: { size: 13, weight: '600' },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
      y: {
        beginAtZero: true,
        grid: { color: 'rgba(148, 163, 184, 0.15)' },
        ticks: { color: '#94a3b8', callback: (v) => formatNumber(v) },
      },
    },
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#94a3b8', usePointStyle: true, pointStyle: 'circle' },
      },
      title: {
        display: true,
        text: 'Normalized Strength Radar',
        color: '#94a3b8',
        font: { size: 13, weight: '600' },
      },
    },
    scales: {
      r: {
        min: 0,
        max: 100,
        ticks: { display: false, stepSize: 25 },
        grid: { color: 'rgba(148, 163, 184, 0.2)' },
        angleLines: { color: 'rgba(148, 163, 184, 0.2)' },
        pointLabels: { color: '#94a3b8', font: { size: 11, weight: '600' } },
      },
    },
  };

  const rows = [
    { label: 'Stars', render: (r) => formatNumber(r.stargazers_count), text: (r) => formatNumber(r.stargazers_count) },
    { label: 'Forks', render: (r) => formatNumber(r.forks_count), text: (r) => formatNumber(r.forks_count) },
    { label: 'Open Issues', render: (r) => formatNumber(r.open_issues_count), text: (r) => formatNumber(r.open_issues_count) },
    {
      label: 'Health',
      render: (r) => {
        const h = getRepoHealth(r);
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${h.badgeClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${h.dotClass}`} />
            {h.label}
          </span>
        );
      },
      text: (r) => getRepoHealth(r).label,
    },
    {
      label: 'Primary Language',
      render: (r) =>
        r.language ? (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: formatLanguageColor(r.language) }}
            />
            {r.language}
          </span>
        ) : (
          'Unspecified'
        ),
      text: (r) => r.language || 'Unspecified',
    },
    {
      label: 'License',
      render: (r) => r.license?.spdx_id || r.license?.name || 'None',
      text: (r) => r.license?.spdx_id || r.license?.name || 'None',
    },
    { label: 'Size', render: (r) => formatBytes(r.size), text: (r) => formatBytes(r.size) },
    { label: 'Default Branch', render: (r) => r.default_branch || 'main', text: (r) => r.default_branch || 'main' },
    { label: 'Created', render: (r) => formatDate(r.created_at), text: (r) => formatDate(r.created_at) },
    { label: 'Last Push', render: (r) => formatRelativeTime(r.pushed_at), text: (r) => formatRelativeTime(r.pushed_at) },
  ];

  const handleCopyMarkdown = async () => {
    const header = `| Metric | ${compareList.map((r) => `[${r.full_name}](${r.html_url})`).join(' | ')} |`;
    const divider = `| --- | ${compareList.map(() => '---').join(' | ')} |`;
    const body = rows.map(
      (row) => `| ${row.label} | ${compareList.map((r) => row.text(r)).join(' | ')} |`
    );
    const markdown = [header, divider, ...body].join('\n');
    try {
      await navigator.clipboard.writeText(markdown);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Direct Add */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
              <Swords className="w-4 h-4" />
              Compare &amp; Tech Showdowns
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Repository Benchmarking Arena
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Compare up to 3 repositories side-by-side or launch a 1-click ecosystem showdown.
            </p>
          </div>

          <form onSubmit={handleAddBySlug} className="flex items-center gap-2 w-full lg:w-auto">
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="Add owner/repo (e.g. facebook/react)"
              className="flex-1 lg:w-64 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={addingRepo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white shrink-0"
            >
              <Plus className="w-4 h-4" />
              {addingRepo ? 'Adding...' : 'Add'}
            </button>
          </form>
        </div>

        {/* 1-Click Tech Showdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {TECH_SHOWDOWNS.map((showdown) => (
            <button
              key={showdown.id}
              type="button"
              disabled={Boolean(loadingShowdown)}
              onClick={() => handleLoadShowdown(showdown)}
              className="text-left p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {loadingShowdown === showdown.id ? 'Loading live data...' : showdown.title}
                </p>
                <GitCompare className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {showdown.subtitle}
              </p>
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {compareList.length === 0 ? (
        <div className="surface-card text-center py-14 px-6">
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            Pick a <strong>Tech Showdown</strong> above, enter any <code className="font-mono">owner/repo</code>, or browse Explore to select repositories.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse Explore
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Comparing {compareList.length} of 3 repositories
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors shadow-sm"
              >
                {copiedMd ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied Markdown!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Markdown Table
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All
              </button>
            </div>
          </div>

          {/* Dual Charts: Bar + 5-Axis Radar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="surface-card p-5">
              <div className="h-72 w-full">
                <Bar data={barData} options={barOptions} />
              </div>
            </div>
            {radarData && (
              <div className="surface-card p-5">
                <div className="h-72 w-full">
                  <Radar data={radarData} options={radarOptions} />
                </div>
              </div>
            )}
          </div>

          {/* Side-by-Side Matrix with Winner Crowns */}
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4 text-xs font-semibold uppercase tracking-wider text-slate-400 w-44">
                    Metric
                  </th>
                  {compareList.map((repo) => (
                    <th key={repo.id} className="p-4 min-w-[220px] align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/repo/${repo.owner.login}/${repo.name}`}
                          className="flex items-center gap-2.5 group"
                        >
                          <img
                            src={repo.owner.avatar_url}
                            alt={repo.owner.login}
                            className="w-8 h-8 rounded-full"
                          />
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600">
                              {repo.name}
                            </p>
                            <p className="text-xs font-normal text-slate-500">{repo.owner.login}</p>
                          </div>
                        </Link>
                        <div className="flex items-center gap-1">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                            title="Open on GitHub"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => removeCompare(repo.id)}
                            className="p-1 text-slate-400 hover:text-rose-500"
                            title="Remove"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {compareList.length >= 2 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {winners.maxStars === repo.id && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <Trophy className="w-2.5 h-2.5" />
                              Most Starred
                            </span>
                          )}
                          {winners.maxForks === repo.id && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <Trophy className="w-2.5 h-2.5" />
                              Most Forked
                            </span>
                          )}
                          {winners.freshest === repo.id && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                              <Trophy className="w-2.5 h-2.5" />
                              Freshest Push
                            </span>
                          )}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {rows.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="p-4 font-medium text-slate-500 dark:text-slate-400">
                      {row.label}
                    </td>
                    {compareList.map((repo) => (
                      <td key={repo.id} className="p-4 font-semibold text-slate-900 dark:text-white">
                        {row.render(repo)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
