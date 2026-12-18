import { useState, useCallback, useRef, useEffect } from 'react';
import axios from 'axios';
import { githubAPI } from '../services/gitHubAPI';
import { ITEMS_PER_PAGE, MAX_SEARCH_RESULTS } from '../utils/constants';

export const useGitHubAPI = () => {
  const [repositories, setRepositories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    hasMore: false,
  });

  const abortRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const executeFetch = useCallback(async (fetcher, { page = 1, append = false }) => {
    if (!append && abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    if (!append) abortRef.current = controller;

    const reqId = ++requestIdRef.current;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
      setErrorCode(null);
    }

    try {
      const data = await fetcher(controller.signal);
      if (reqId !== requestIdRef.current) return;

      const items = Array.isArray(data?.items) ? data.items : [];
      const rawTotal = Number(data?.total_count || 0);
      const cappedTotal = Math.min(rawTotal, MAX_SEARCH_RESULTS);
      const totalPages = Math.max(1, Math.ceil(cappedTotal / ITEMS_PER_PAGE));

      if (append) {
        setRepositories((prev) => {
          const seen = new Set(prev.map((r) => r.id));
          const uniqueNew = items.filter((r) => !seen.has(r.id));
          return [...prev, ...uniqueNew];
        });
      } else {
        setRepositories(items);
      }

      setPagination({
        currentPage: page,
        totalPages,
        totalCount: rawTotal,
        hasMore: items.length >= ITEMS_PER_PAGE && page < totalPages,
      });
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError' || err.code === 'ERR_CANCELED') {
        return;
      }
      if (reqId !== requestIdRef.current) return;
      setError(err.message || 'Failed to fetch repositories.');
      setErrorCode(err.code || 'UNKNOWN');
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  const searchRepositories = useCallback(
    async (query, filters = {}, append = false) => {
      if (!query || !query.trim()) {
        setRepositories([]);
        setPagination({ currentPage: 1, totalPages: 1, totalCount: 0, hasMore: false });
        return;
      }
      const { sort = 'stars', order = 'desc', page = 1, forceRefresh = false } = filters;
      await executeFetch(
        (signal) =>
          githubAPI.searchRepositories(query, sort, order, page, ITEMS_PER_PAGE, {
            signal,
            forceRefresh,
          }),
        { page, append }
      );
    },
    [executeFetch]
  );

  const fetchTrending = useCallback(
    async ({ language = '', since = 'weekly', page = 1, forceRefresh = false } = {}, append = false) => {
      await executeFetch(
        (signal) =>
          githubAPI.getTrendingRepos(language, since, page, { signal, forceRefresh }),
        { page, append }
      );
    },
    [executeFetch]
  );

  const loadMore = useCallback(
    (params) => {
      if (loading || loadingMore || !pagination.hasMore) return;
      const nextPage = pagination.currentPage + 1;
      if (params.mode === 'trending') {
        fetchTrending({ ...params, page: nextPage }, true);
      } else {
        searchRepositories(params.query, { ...params, page: nextPage }, true);
      }
    },
    [loading, loadingMore, pagination, fetchTrending, searchRepositories]
  );

  return {
    repositories,
    loading,
    loadingMore,
    error,
    errorCode,
    pagination,
    searchRepositories,
    fetchTrending,
    loadMore,
  };
};
