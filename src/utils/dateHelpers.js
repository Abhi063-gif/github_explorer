export const formatRelativeTime = (dateString) => {
  if (!dateString) return 'Unknown';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Unknown';

  const now = Date.now();
  const diffSeconds = Math.max(0, Math.floor((now - date.getTime()) / 1000));

  if (diffSeconds < 60) return 'just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
};

export const isDateInRange = (date, startDate, endDate) => {
  const checkDate = new Date(date);
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  if (start && checkDate < start) return false;
  if (end && checkDate > end) return false;
  return true;
};

export const getDateRangePresets = () => {
  const now = new Date();
  return {
    day: { start: new Date(now.getTime() - 24 * 60 * 60 * 1000), end: now },
    week: { start: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), end: now },
    month: { start: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), end: now },
    quarter: { start: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000), end: now },
    year: { start: new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000), end: now },
  };
};

export const formatDateForAPI = (date) => {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export const getDateDaysAgo = (days) => {
  const d = new Date(Date.now() - days * 86400000);
  return d.toISOString().split('T')[0];
};

export const parseISO = (dateString) => new Date(dateString);

export const isValidDate = (date) => date instanceof Date && !Number.isNaN(date.getTime());

export const getRepoHealth = (repository) => {
  if (!repository) {
    return {
      label: 'Unknown',
      badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
      dotClass: 'bg-slate-400',
      description: 'Activity status unavailable',
    };
  }

  if (repository.archived) {
    return {
      label: 'Archived',
      badgeClass: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      dotClass: 'bg-rose-500',
      description: 'This repository is archived and read-only',
    };
  }

  const lastDate = repository.pushed_at || repository.updated_at;
  const parsed = lastDate ? new Date(lastDate) : null;
  if (!parsed || Number.isNaN(parsed.getTime())) {
    return {
      label: 'Unknown',
      badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
      dotClass: 'bg-slate-400',
      description: 'Activity status unavailable',
    };
  }

  const daysSincePush = Math.max(0, (Date.now() - parsed.getTime()) / 86400000);

  if (daysSincePush <= 30) {
    return {
      label: 'Active',
      badgeClass: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      dotClass: 'bg-emerald-500',
      description: 'Updated within the last 30 days',
    };
  }

  if (daysSincePush <= 180) {
    return {
      label: 'Maintained',
      badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      dotClass: 'bg-indigo-500',
      description: 'Updated within the last 6 months',
    };
  }

  if (daysSincePush <= 365) {
    return {
      label: 'Slowing',
      badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
      dotClass: 'bg-amber-500',
      description: 'No code pushes in 6–12 months',
    };
  }

  return {
    label: 'Stale',
    badgeClass: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
    dotClass: 'bg-slate-400',
    description: 'No code pushes in over 1 year',
  };
};
