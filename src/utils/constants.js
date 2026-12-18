export const GITHUB_API_BASE = 'https://api.github.com';

export const ITEMS_PER_PAGE = 30;
export const MAX_SEARCH_RESULTS = 1000;

export const SORT_OPTIONS = [
  { value: 'stars', label: 'Most Stars' },
  { value: 'forks', label: 'Most Forks' },
  { value: 'updated', label: 'Recently Updated' },
  { value: 'best-match', label: 'Best Match' },
];

export const TIME_RANGES = [
  { value: 'daily', label: 'Today', days: 1 },
  { value: 'weekly', label: 'This Week', days: 7 },
  { value: 'monthly', label: 'This Month', days: 30 },
];

export const MIN_STARS_OPTIONS = [
  { value: '', label: 'Any stars' },
  { value: '50', label: '50+ stars' },
  { value: '500', label: '500+ stars' },
  { value: '1000', label: '1K+ stars' },
  { value: '5000', label: '5K+ stars' },
  { value: '10000', label: '10K+ stars' },
];

export const LANGUAGES = [
  { value: '', label: 'All Languages' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'rust', label: 'Rust' },
  { value: 'go', label: 'Go' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'dart', label: 'Dart' },
];

export const EXPLORE_PRESETS = [
  {
    id: 'trending-daily',
    label: 'Trending Today',
    mode: 'trending',
    since: 'daily',
    language: '',
    description: 'Fastest-rising repositories created in the last 24 hours',
  },
  {
    id: 'trending-weekly',
    label: 'Trending This Week',
    mode: 'trending',
    since: 'weekly',
    language: '',
    description: 'Standout new projects gaining traction over the past 7 days',
  },
  {
    id: 'ai-agents',
    label: 'AI & LLM Agents',
    mode: 'search',
    query: 'topic:ai-agents OR topic:llm OR topic:rag',
    language: '',
    minStars: '500',
    description: 'Popular frameworks, agents, and LLM tooling',
  },
  {
    id: 'web-frameworks',
    label: 'Modern Web UI',
    mode: 'search',
    query: 'topic:react OR topic:nextjs OR topic:tailwindcss',
    language: 'typescript',
    minStars: '1000',
    description: 'Top TypeScript & React ecosystem libraries',
  },
  {
    id: 'systems-rust',
    label: 'Systems & Rust',
    mode: 'search',
    query: 'cli OR runtime OR compiler',
    language: 'rust',
    minStars: '500',
    description: 'High-performance developer tools written in Rust',
  },
  {
    id: 'devtools-cloud',
    label: 'DevOps & Cloud',
    mode: 'search',
    query: 'topic:kubernetes OR topic:docker OR topic:terraform',
    language: '',
    minStars: '1000',
    description: 'Infrastructure, containers, and cloud-native utilities',
  },
];

export const QUICK_TOPICS = [
  { label: 'React', query: 'react' },
  { label: 'AI Agents', query: 'ai agent' },
  { label: 'TypeScript', query: 'typescript' },
  { label: 'Rust CLI', query: 'cli language:rust' },
  { label: 'Design Systems', query: 'design system ui' },
  { label: 'Developer Tools', query: 'developer tools' },
];
