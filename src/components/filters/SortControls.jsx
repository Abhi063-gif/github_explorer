import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { SORT_OPTIONS } from '../../utils/constants';

export const SortControls = ({ sortBy, sortOrder, onSortChange, onOrderChange }) => {
  const toggleOrder = () => {
    onOrderChange(sortOrder === 'desc' ? 'asc' : 'desc');
  };

  return (
    <div className="flex items-center gap-2">
      <select
        aria-label="Sort repositories by"
        value={sortBy}
        onChange={(e) => onSortChange(e.target.value)}
        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm"
      >
        {SORT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={toggleOrder}
        className="inline-flex items-center justify-center p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm transition-colors"
        title={sortOrder === 'desc' ? 'Descending (click to switch)' : 'Ascending (click to switch)'}
        aria-label={sortOrder === 'desc' ? 'Sort descending' : 'Sort ascending'}
      >
        {sortOrder === 'desc' ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />}
      </button>
    </div>
  );
};
