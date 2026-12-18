import React from 'react';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { ShieldAlert, ShieldCheck, Award } from 'lucide-react';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export const RepoScorecard = ({ scorecard }) => {
  if (!scorecard) return null;

  const radarData = {
    labels: scorecard.dimensions.map((d) => d.label),
    datasets: [
      {
        label: 'Score',
        data: scorecard.dimensions.map((d) => d.score),
        backgroundColor: 'rgba(99, 102, 241, 0.22)',
        borderColor: 'rgb(99, 102, 241)',
        pointBackgroundColor: 'rgb(99, 102, 241)',
        pointBorderColor: '#ffffff',
        borderWidth: 2,
      },
    ],
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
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

  const gradeColor =
    scorecard.overall >= 82
      ? 'from-emerald-500 to-teal-600'
      : scorecard.overall >= 65
      ? 'from-indigo-500 to-violet-600'
      : 'from-amber-500 to-orange-600';

  return (
    <div className="surface-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-7 space-y-5">
        <div className="flex items-center gap-4">
          <div
            className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradeColor} text-white flex flex-col items-center justify-center shadow-lg shrink-0`}
          >
            <span className="text-2xl font-extrabold leading-none">{scorecard.grade}</span>
            <span className="text-[10px] font-medium opacity-90 mt-0.5">
              {scorecard.overall}/100
            </span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Award className="w-4 h-4" />
              Engineering Scorecard
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Repository Health &amp; Resilience
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Weighted across commit momentum, community adoption, governance, releases, and issue
              hygiene
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scorecard.dimensions.map((dim) => (
            <div key={dim.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300 font-medium">{dim.label}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {dim.score}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-500"
                  style={{ width: `${dim.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs border ${
            scorecard.busFactor.status === 'warn'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-300'
          }`}
        >
          {scorecard.busFactor.status === 'warn' ? (
            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          )}
          <span>
            <strong>Bus Factor:</strong> {scorecard.busFactor.label}
          </span>
        </div>
      </div>

      <div className="lg:col-span-5 h-60">
        <Radar data={radarData} options={radarOptions} />
      </div>
    </div>
  );
};
