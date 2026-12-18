import React, { createContext, useContext, useState, useEffect } from 'react';

const COMPARE_KEY = 'gh-explorer-compare';
const MAX_COMPARE = 3;

const CompareContext = createContext(null);

const loadInitialCompare = () => {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return [];
    const saved = window.sessionStorage.getItem(COMPARE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE) : [];
  } catch {
    return [];
  }
};

export const CompareProvider = ({ children }) => {
  const [compareList, setCompareList] = useState(loadInitialCompare);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(COMPARE_KEY, JSON.stringify(compareList));
    } catch {
      // Ignore
    }
  }, [compareList]);

  const isInCompare = (repo) => {
    if (!repo?.id) return false;
    return compareList.some((item) => item.id === repo.id);
  };

  const toggleCompare = (repo) => {
    if (!repo?.id) return;
    setCompareList((prev) => {
      if (prev.some((item) => item.id === repo.id)) {
        return prev.filter((item) => item.id !== repo.id);
      }
      if (prev.length >= MAX_COMPARE) {
        return [...prev.slice(1), repo];
      }
      return [...prev, repo];
    });
  };

  const removeCompare = (id) => {
    setCompareList((prev) => prev.filter((item) => item.id !== id));
  };

  const setCompareRepos = (repos) => {
    setCompareList((repos || []).slice(0, MAX_COMPARE));
  };

  const clearCompare = () => setCompareList([]);

  return (
    <CompareContext.Provider
      value={{
        compareList,
        maxCompare: MAX_COMPARE,
        isInCompare,
        toggleCompare,
        removeCompare,
        setCompareRepos,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export const useCompare = () => {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used within CompareProvider');
  }
  return ctx;
};
