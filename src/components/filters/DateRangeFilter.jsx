import React from 'react';
import { Calendar, X } from 'lucide-react';
import { formatDateForAPI, getDateDaysAgo } from '../../utils/dateHelpers';

export const DateRangeFilter = ({ startDate, endDate, onStartDateChange, onEndDateChange }) => {
  const presetRanges = [
    { label: 'Last 7d', days: 7 },
    { label: 'Last 30d', days: 30 },
    { label: 'Last 90d', days: 90 },
    { label: 'Last 1y', days: 365 },
  ];

  const applyPreset = (days) => {
    onStartDateChange(getDateDaysAgo(days));
    onEndDateChange(formatDateForAPI(new Date()));
  };

  const clearDates = () => {
    onStartDateChange('');
    onEndDateChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
          <Calendar className="w-3.5 h-3.5" />
          <span>Created Date Range</span>
        </div>
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={clearDates}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500"
          >
            <X className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            From
          </label>
          <input
            type="date"
            value={formatDateForAPI(startDate)}
            onChange={(e) => onStartDateChange(e.target.value || '')}
            className="block w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div>
          <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            To
          </label>
          <input
            type="date"
            value={formatDateForAPI(endDate)}
            onChange={(e) => onEndDateChange(e.target.value || '')}
            className="block w-full px-3 py-1.5 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {presetRanges.map((range) => (
          <button
            type="button"
            key={range.label}
            onClick={() => applyPreset(range.days)}
            className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 transition-colors"
          >
            {range.label}
          </button>
        ))}
      </div>
    </div>
  );
};
