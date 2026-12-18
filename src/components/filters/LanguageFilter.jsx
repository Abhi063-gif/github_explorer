import React from 'react';
import { LANGUAGES } from '../../utils/constants';

export const LanguageFilter = ({ value, onChange }) => {
  return (
    <select
      aria-label="Filter by programming language"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-sm"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.value || 'all'} value={lang.value}>
          {lang.label}
        </option>
      ))}
    </select>
  );
};
