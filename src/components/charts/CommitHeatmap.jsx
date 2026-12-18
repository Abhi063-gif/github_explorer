import React, { useState, useMemo } from 'react';
import { CalendarDays, Flame } from 'lucide-react';

const LEVEL_CLASSES = [
  'bg-slate-100 dark:bg-slate-800/80',
  'bg-emerald-200 dark:bg-emerald-950/90',
  'bg-emerald-400 dark:bg-emerald-700',
  'bg-emerald-500 dark:bg-emerald-500',
  'bg-emerald-600 dark:bg-emerald-400',
];

export const CommitHeatmap = ({ commitActivity = [] }) => {
  const [hovered, setHovered] = useState(null);

  const summary = useMemo(() => {
    if (!Array.isArray(commitActivity) || commitActivity.length === 0) return null;

    let totalCommits = 0;
    let maxDay = 0;
    let activeWeeks = 0;

    const weeks = commitActivity.slice(-52).map((week) => {
      const weekStart = week.week * 1000;
      const days = Array.isArray(week.days) ? week.days : [0, 0, 0, 0, 0, 0, 0];
      if ((week.total || 0) > 0) activeWeeks += 1;

      const cells = days.map((count, dayIdx) => {
        totalCommits += count;
        if (count > maxDay) maxDay = count;
        const dateStr = new Date(weekStart + dayIdx * 86400000).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        return { count, dateStr };
      });

      return { weekStart, cells };
    });

    const getLevel = (count) => {
      if (count <= 0) return 0;
      if (maxDay <= 3) return Math.min(4, count);
      const ratio = count / maxDay;
      if (ratio <= 0.25) return 1;
      if (ratio <= 0.5) return 2;
      if (ratio <= 0.75) return 3;
      return 4;
    };

    return { weeks, totalCommits, maxDay, activeWeeks, getLevel };
  }, [commitActivity]);

  if (!summary) {
    return (
      <div className="surface-card p-6 text-center text-sm text-slate-500 dark:text-slate-400">
        GitHub is still computing the 52-week commit heatmap for this repository. Refresh shortly.
      </div>
    );
  }

  return (
    <div className="surface-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-emerald-500" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            52-Week Commit Heatmap
          </h3>
        </div>

        <div className="flex items-center flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>
            <strong className="text-slate-900 dark:text-white">
              {summary.totalCommits.toLocaleString()}
            </strong>{' '}
            commits / year
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <strong className="text-slate-900 dark:text-white">{summary.activeWeeks}</strong> active
            weeks
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-1 min-w-max">
          {summary.weeks.map((week) => (
            <div key={week.weekStart} className="flex flex-col gap-1">
              {week.cells.map((cell, idx) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  title={`${cell.count} commits on ${cell.dateStr}`}
                  className={`w-3 h-3 rounded-[3px] transition-transform hover:scale-125 ${
                    LEVEL_CLASSES[summary.getLevel(cell.count)]
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>
          {hovered ? (
            <span className="text-slate-700 dark:text-slate-200 font-medium">
              {hovered.count} {hovered.count === 1 ? 'commit' : 'commits'} on {hovered.dateStr}
            </span>
          ) : (
            'Hover any day cell to inspect daily commit activity'
          )}
        </span>

        <div className="flex items-center gap-1">
          <span>Less</span>
          {LEVEL_CLASSES.map((cls, i) => (
            <span key={i} className={`w-2.5 h-2.5 rounded-[2px] ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
