import axios from 'axios';
import { getDateDaysAgo } from '../utils/dateHelpers';
import { ITEMS_PER_PAGE, MAX_SEARCH_RESULTS } from '../utils/constants';

const GITHUB_API_BASE =
  (typeof process !== 'undefined' && process.env?.REACT_APP_GITHUB_API_URL) ||
  'https://api.github.com';

const TOKEN_STORAGE_KEY = 'gh-explorer-token';
const CACHE_PREFIX = 'gh-exp-cache:v2:';
const SEARCH_CACHE_TTL_MS = 5 * 60 * 1000;
const DETAIL_CACHE_TTL_MS = 10 * 60 * 1000;

const memoryCache = new Map();
const rateLimitListeners = new Set();

let currentRateLimit = {
  remaining: null,
  limit: null,
  resetAt: null,
  resource: 'core',
  isAuthenticated: false,
};

const isPlaceholderToken = (token) => {
  if (!token || typeof token !== 'string') return true;
  const trimmed = token.trim();
  if (!trimmed) return true;
  // Reject placeholder tokens like ghp_xxxxxxxx...
  if (/x{6,}/i.test(trimmed) || trimmed.includes('your_token')) return true;
  return false;
};

export const getUserToken = () => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!isPlaceholderToken(stored)) return stored.trim();
    }
  } catch {
    // Ignore storage access errors
  }

  const envToken =
    (typeof process !== 'undefined' ? process.env?.REACT_APP_GITHUB_TOKEN : undefined) || '';
  return isPlaceholderToken(envToken) ? '' : envToken.trim();
};

export const hasValidToken = () => Boolean(getUserToken());

export const setUserToken = (token) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const trimmed = (token || '').trim();
      if (!trimmed || isPlaceholderToken(trimmed)) {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      } else {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, trimmed);
      }
    }
  } catch {
    // Ignore storage errors
  }
  clearCache();
  notifyRateLimit({ ...currentRateLimit, isAuthenticated: hasValidToken() });
};

export const clearUserToken = () => setUserToken('');

export const getRateLimitState = () => currentRateLimit;

export const subscribeRateLimit = (listener) => {
  rateLimitListeners.add(listener);
  listener(currentRateLimit);
  return () => rateLimitListeners.delete(listener);
};

const notifyRateLimit = (next) => {
  currentRateLimit = next;
  rateLimitListeners.forEach((listener) => {
    try {
      listener(currentRateLimit);
    } catch {
      // Ignore subscriber errors
    }
  });
};

const updateRateLimitFromHeaders = (headers = {}) => {
  const remaining = headers['x-ratelimit-remaining'];
  const limit = headers['x-ratelimit-limit'];
  const reset = headers['x-ratelimit-reset'];
  const resource = headers['x-ratelimit-resource'] || 'core';

  if (remaining !== undefined && limit !== undefined) {
    notifyRateLimit({
      remaining: Number(remaining),
      limit: Number(limit),
      resetAt: reset ? Number(reset) * 1000 : null,
      resource,
      isAuthenticated: hasValidToken(),
    });
  }
};

const getFromCache = (key) => {
  const now = Date.now();
  const memEntry = memoryCache.get(key);
  if (memEntry && memEntry.expiresAt > now) {
    return memEntry.data;
  }
  memoryCache.delete(key);

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(CACHE_PREFIX + key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.expiresAt > now) {
          memoryCache.set(key, parsed);
          return parsed.data;
        }
        window.sessionStorage.removeItem(CACHE_PREFIX + key);
      }
    }
  } catch {
    // Ignore storage quota / parse errors
  }
  return null;
};

const setInCache = (key, data, ttlMs) => {
  const entry = { data, expiresAt: Date.now() + ttlMs };
  memoryCache.set(key, entry);
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
    }
  } catch {
    // Ignore sessionStorage quota limits
  }
};

export const clearCache = () => {
  memoryCache.clear();
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const toRemove = [];
      for (let i = 0; i < window.sessionStorage.length; i++) {
        const k = window.sessionStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX)) toRemove.push(k);
      }
      toRemove.forEach((k) => window.sessionStorage.removeItem(k));
    }
  } catch {
    // Ignore
  }
};

export class GitHubApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', resetAt = null } = {}) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = status;
    this.code = code;
    this.resetAt = resetAt;
  }
}

const api = axios.create({
  baseURL: GITHUB_API_BASE,
  headers: {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getUserToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    updateRateLimitFromHeaders(response.headers);
    return response;
  },
  (error) => {
    if (axios.isCancel(error) || error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
      return Promise.reject(error);
    }

    const status = error?.response?.status || 0;
    const headers = error?.response?.headers || {};
    updateRateLimitFromHeaders(headers);

    const apiMessage = error?.response?.data?.message || '';
    const resetAt = headers['x-ratelimit-reset']
      ? Number(headers['x-ratelimit-reset']) * 1000
      : null;

    if (status === 401) {
      return Promise.reject(
        new GitHubApiError(
          'Your GitHub token appears invalid or expired. Clear or update it in API Settings.',
          { status, code: 'UNAUTHORIZED', resetAt }
        )
      );
    }

    if (status === 403 || status === 429) {
      const resetText = resetAt
        ? ` Resets at ${new Date(resetAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
        : '';
      return Promise.reject(
        new GitHubApiError(
          `GitHub API rate limit reached.${resetText} Add an optional personal access token in API Settings for 5,000 requests/hour.`,
          { status, code: 'RATE_LIMIT', resetAt }
        )
      );
    }

    if (status === 404) {
      return Promise.reject(
        new GitHubApiError('Repository or resource not found on GitHub.', {
          status,
          code: 'NOT_FOUND',
        })
      );
    }

    if (status === 422) {
      return Promise.reject(
        new GitHubApiError(
          apiMessage || 'Search query validation failed or exceeded GitHub’s 1,000-result cap.',
          { status, code: 'VALIDATION' }
        )
      );
    }

    if (!error.response) {
      return Promise.reject(
        new GitHubApiError('Network error reaching api.github.com. Check your internet connection.', {
          status: 0,
          code: 'NETWORK',
        })
      );
    }

    return Promise.reject(
      new GitHubApiError(apiMessage || error.message || 'GitHub API request failed.', {
        status,
        code: 'UNKNOWN',
      })
    );
  }
);

export async function searchRepositories(
  query,
  sort = 'stars',
  order = 'desc',
  page = 1,
  per_page = ITEMS_PER_PAGE,
  options = {}
) {
  const q = (query || '').trim();
  if (!q) return { total_count: 0, incomplete_results: false, items: [] };

  const safePage = Math.max(1, Math.min(page, Math.floor(MAX_SEARCH_RESULTS / per_page)));
  const effectiveSort = sort === 'best-match' ? undefined : sort;
  const cacheKey = `search:${q}:${effectiveSort || 'best'}:${order}:${safePage}:${per_page}`;

  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const params = { q, order, page: safePage, per_page };
  if (effectiveSort) params.sort = effectiveSort;

  const response = await api.get('/search/repositories', {
    params,
    signal: options.signal,
  });

  setInCache(cacheKey, response.data, SEARCH_CACHE_TTL_MS);
  return response.data;
}

export async function getTrendingRepos(language = '', since = 'weekly', page = 1, options = {}) {
  const dateMap = { daily: 1, weekly: 7, monthly: 30 };
  const daysAgo = dateMap[since] ?? 7;
  const dateStr = getDateDaysAgo(daysAgo);
  const minStars = since === 'daily' ? 10 : since === 'weekly' ? 25 : 50;
  const query = `created:>${dateStr} stars:>=${minStars}${language ? ` language:${language}` : ''}`;
  return searchRepositories(query, 'stars', 'desc', page, ITEMS_PER_PAGE, options);
}

export async function getRepository(owner, repo, options = {}) {
  const cacheKey = `repo:${owner}/${repo}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/repos/${owner}/${repo}`, { signal: options.signal });
  setInCache(cacheKey, response.data, DETAIL_CACHE_TTL_MS);
  return response.data;
}

export async function getLanguages(owner, repo, options = {}) {
  const cacheKey = `langs:${owner}/${repo}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/repos/${owner}/${repo}/languages`, {
    signal: options.signal,
  });
  setInCache(cacheKey, response.data, DETAIL_CACHE_TTL_MS);
  return response.data;
}

export async function getRepositoryReadme(owner, repo, options = {}) {
  const cacheKey = `readme:${owner}/${repo}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached !== null) return cached;
  }

  try {
    const response = await api.get(`/repos/${owner}/${repo}/readme`, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      signal: options.signal,
      transformResponse: [(data) => data],
    });
    const text = typeof response.data === 'string' ? response.data.slice(0, 16000) : '';
    setInCache(cacheKey, text, DETAIL_CACHE_TTL_MS);
    return text;
  } catch (err) {
    if (err?.status === 404) {
      setInCache(cacheKey, '', DETAIL_CACHE_TTL_MS);
      return '';
    }
    throw err;
  }
}

export async function getRepositoryStats(owner, repo, options = {}) {
  const cacheKey = `stats:${owner}/${repo}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const [contributorsRes, releasesRes, commitActivityRes, openIssuesRes, closedIssuesRes] =
    await Promise.allSettled([
      api.get(`/repos/${owner}/${repo}/contributors`, {
        params: { per_page: 10 },
        signal: options.signal,
      }),
      api.get(`/repos/${owner}/${repo}/releases`, {
        params: { per_page: 5 },
        signal: options.signal,
      }),
      api.get(`/repos/${owner}/${repo}/stats/commit_activity`, {
        signal: options.signal,
      }),
      api.get('/search/issues', {
        params: { q: `repo:${owner}/${repo} type:issue state:open`, per_page: 1 },
        signal: options.signal,
      }),
      api.get('/search/issues', {
        params: { q: `repo:${owner}/${repo} type:issue state:closed`, per_page: 1 },
        signal: options.signal,
      }),
    ]);

  const contributors =
    contributorsRes.status === 'fulfilled' && Array.isArray(contributorsRes.value.data)
      ? contributorsRes.value.data
      : [];

  const releases =
    releasesRes.status === 'fulfilled' && Array.isArray(releasesRes.value.data)
      ? releasesRes.value.data
      : [];

  // GitHub returns 202 with {} while computing commit_activity
  const commitActivity =
    commitActivityRes.status === 'fulfilled' && Array.isArray(commitActivityRes.value.data)
      ? commitActivityRes.value.data
      : [];

  const issueCounts = {
    open:
      openIssuesRes.status === 'fulfilled'
        ? openIssuesRes.value.data?.total_count ?? null
        : null,
    closed:
      closedIssuesRes.status === 'fulfilled'
        ? closedIssuesRes.value.data?.total_count ?? null
        : null,
  };

  const result = { contributors, releases, commitActivity, issueCounts };
  setInCache(cacheKey, result, DETAIL_CACHE_TTL_MS);
  return result;
}

export async function getUserProfile(username, options = {}) {
  const cacheKey = `user:${username}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/users/${username}`, { signal: options.signal });
  setInCache(cacheKey, response.data, DETAIL_CACHE_TTL_MS);
  return response.data;
}

export async function getUserRepos(username, options = {}) {
  const cacheKey = `user-repos:${username}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/users/${username}/repos`, {
    params: { sort: 'updated', per_page: 30 },
    signal: options.signal,
  });
  const sorted = Array.isArray(response.data)
    ? [...response.data].sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    : [];
  setInCache(cacheKey, sorted, DETAIL_CACHE_TTL_MS);
  return sorted;
}

export async function getUserEvents(username, options = {}) {
  const cacheKey = `user-events:${username}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/users/${username}/events/public`, {
    params: { per_page: 25 },
    signal: options.signal,
  });
  const events = Array.isArray(response.data) ? response.data : [];
  setInCache(cacheKey, events, SEARCH_CACHE_TTL_MS);
  return events;
}

export async function getRepoTree(owner, repo, branch = 'main', options = {}) {
  const cacheKey = `tree:${owner}/${repo}:${branch}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached) return cached;
  }

  const response = await api.get(`/repos/${owner}/${repo}/git/trees/${branch}`, {
    params: { recursive: 1 },
    signal: options.signal,
  });
  const data = {
    truncated: Boolean(response.data?.truncated),
    tree: Array.isArray(response.data?.tree) ? response.data.tree : [],
  };
  setInCache(cacheKey, data, DETAIL_CACHE_TTL_MS);
  return data;
}

export async function getRepoFileContent(owner, repo, filePath, options = {}) {
  const cacheKey = `file:${owner}/${repo}:${filePath}`;
  if (!options.forceRefresh) {
    const cached = getFromCache(cacheKey);
    if (cached !== null) return cached;
  }

  const encodedPath = filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

  const response = await api.get(`/repos/${owner}/${repo}/contents/${encodedPath}`, {
    headers: { Accept: 'application/vnd.github.raw+json' },
    signal: options.signal,
    transformResponse: [(data) => data],
  });

  const content =
    typeof response.data === 'string'
      ? response.data.slice(0, 80000)
      : JSON.stringify(response.data, null, 2).slice(0, 80000);
  setInCache(cacheKey, content, DETAIL_CACHE_TTL_MS);
  return content;
}

export async function fetchRateLimitStatus() {
  const response = await api.get('/rate_limit');
  const core = response.data?.resources?.core;
  const search = response.data?.resources?.search;
  if (core) {
    notifyRateLimit({
      remaining: core.remaining,
      limit: core.limit,
      resetAt: core.reset * 1000,
      resource: 'core',
      searchRemaining: search?.remaining ?? null,
      searchLimit: search?.limit ?? null,
      isAuthenticated: hasValidToken(),
    });
  }
  return response.data;
}

export const githubAPI = {
  searchRepositories,
  getTrendingRepos,
  getRepository,
  getRepositoryStats,
  getLanguages,
  getRepositoryReadme,
  getUserProfile,
  getUserRepos,
  getUserEvents,
  getRepoTree,
  getRepoFileContent,
  fetchRateLimitStatus,
  getUserToken,
  setUserToken,
  clearUserToken,
  hasValidToken,
  clearCache,
};
