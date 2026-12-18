export const formatNumber = (num) => {
  if (num === null || num === undefined || Number.isNaN(Number(num))) return '0';
  const value = Number(num);
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return value.toLocaleString();
};

export const formatDate = (dateString) => {
  if (!dateString) return 'Unknown';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatBytes = (kb) => {
  if (kb === null || kb === undefined || Number.isNaN(Number(kb))) return '0 KB';
  const value = Number(kb);
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} GB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} MB`;
  return `${Math.round(value)} KB`;
};

const LANGUAGE_COLORS = {
  javascript: '#f1e05a',
  typescript: '#3178c6',
  python: '#3572A5',
  java: '#b07219',
  go: '#00ADD8',
  rust: '#dea584',
  cpp: '#f34b7d',
  'c++': '#f34b7d',
  c: '#555555',
  csharp: '#178600',
  'c#': '#178600',
  php: '#4F5D95',
  ruby: '#701516',
  swift: '#F05138',
  kotlin: '#A97BFF',
  dart: '#00B4AB',
  scala: '#c22d40',
  clojure: '#db5855',
  html: '#e34c26',
  css: '#563d7c',
  scss: '#c6538c',
  shell: '#89e051',
  vue: '#41b883',
  svelte: '#ff3e00',
  jupyter: '#DA5B0B',
  'jupyter notebook': '#DA5B0B',
};

export const formatLanguageColor = (language) => {
  if (!language) return '#64748b';
  return LANGUAGE_COLORS[language.toLowerCase()] || '#64748b';
};
