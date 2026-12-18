import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  subscribeRateLimit,
  getRateLimitState,
  fetchRateLimitStatus,
  setUserToken,
  clearUserToken,
  getUserToken,
  hasValidToken,
} from '../services/gitHubAPI';

const RateLimitContext = createContext(null);

export const RateLimitProvider = ({ children }) => {
  const [rateLimit, setRateLimit] = useState(getRateLimitState);
  const [tokenModalOpen, setTokenModalOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeRateLimit(setRateLimit);
    return unsubscribe;
  }, []);

  const refreshRateLimit = useCallback(async () => {
    try {
      await fetchRateLimitStatus();
    } catch {
      // Ignore silent refresh error
    }
  }, []);

  const saveToken = useCallback(async (token) => {
    setUserToken(token);
    await fetchRateLimitStatus();
  }, []);

  const removeToken = useCallback(async () => {
    clearUserToken();
    try {
      await fetchRateLimitStatus();
    } catch {
      // Ignore
    }
  }, []);

  return (
    <RateLimitContext.Provider
      value={{
        rateLimit,
        tokenModalOpen,
        openTokenModal: () => setTokenModalOpen(true),
        closeTokenModal: () => setTokenModalOpen(false),
        saveToken,
        removeToken,
        refreshRateLimit,
        currentToken: getUserToken(),
        hasToken: hasValidToken(),
      }}
    >
      {children}
    </RateLimitContext.Provider>
  );
};

export const useRateLimit = () => {
  const ctx = useContext(RateLimitContext);
  if (!ctx) {
    throw new Error('useRateLimit must be used within RateLimitProvider');
  }
  return ctx;
};
