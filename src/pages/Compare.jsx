import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { GitCompare, X, ExternalLink, ArrowLeft, Trash2, Copy, Check } from 'lucide-react';
import { useCompare } from '../context/CompareContext';
import { formatNumber, formatDate, formatBytes, formatLanguageColor } from '../utils/formatters';
import { formatRelativeTime, getRepoHealth } from '../utils/dateHelpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export const Compare = () => {
  const { compareList, removeCompare, clearCompare } = useCompare();
  const [copiedMd, setCopiedMd] = useState(false);

  const chartData = useMemo(() => {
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

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: { color: '#94a3b8', usePointStyle: true, pointStyle: 'circle' },
      },
      title: {
        display: true,
        text: 'Metrics Comparison',
        color: '#94a3b8',
        font: { size: 14, weight: '600' },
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

  if (compareList.length === 0) {
    return (
      <div className="surface-card text-center py-16 px-6 max-w-xl mx-auto my-8">
        <div className="mx-auto w-14 h-14 bg-indigo-50 dark:bg-indigo-950/60 rounded-2xl flex items-center justify-center mb-4">
          <GitCompare className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          Compare Repositories Side-by-Side
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Click the Compare icon on up to 3 repository cards in Explore or on any repository detail
          page to evaluate stars, forks, license, activity, and size side-by-side.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Browse Repositories
        </Link>
      </div>
    );
  }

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
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Repository Comparison
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Comparing {compareList.length} of 3 selected repositories
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Add More
          </Link>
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

      {/* Visual Chart */}
      <div className="surface-card p-5">
        <div className="h-72 w-full">
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>

      {/* Side-by-Side Matrix */}
      <div className="surface-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800">
              <th className="p-4 text-xs font-semibold uppercase tracking-wider text-slate-400 w-44">
                Metric
              </th>
              {compareList.map((repo) => (
                <th key={repo.id} className="p-4 min-w-[220px]">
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
    </div>
  );
};
