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
