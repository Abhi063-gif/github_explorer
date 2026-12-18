import React, { useState, useEffect } from 'react';
import { Key, X, CheckCircle2, AlertTriangle, Trash2, ShieldCheck, ExternalLink } from 'lucide-react';
import { useRateLimit } from '../../context/RateLimitContext';

export const TokenSettingsModal = () => {
  const {
    tokenModalOpen,
    closeTokenModal,
    saveToken,
    removeToken,
    currentToken,
    hasToken,
    rateLimit,
  } = useRateLimit();

  const [tokenInput, setTokenInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    if (tokenModalOpen) {
      setTokenInput(currentToken || '');
      setFeedback(null);
    }
  }, [tokenModalOpen, currentToken]);

  if (!tokenModalOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) {
      await handleClear();
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await saveToken(trimmed);
      setFeedback({
        type: 'success',
        message: 'Token verified! Higher GitHub API rate limits are now active.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Could not verify token. Check that it is valid.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await removeToken();
      setTokenInput('');
      setFeedback({
        type: 'success',
        message: 'Token removed. Using unauthenticated public GitHub API access.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
      onClick={closeTokenModal}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                GitHub API Settings
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Optional Personal Access Token for 5,000 req/hr
              </p>
            </div>
          </div>
          <button
            onClick={closeTokenModal}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p>
                Your token is stored <strong>only in your browser&apos;s localStorage</strong> and sent
                directly to <code className="font-mono">api.github.com</code>.
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Public repository discovery works with <strong>zero scopes</strong> (a fine-grained
                token with public read access only is ideal).
              </p>
            </div>
          </div>

          {rateLimit.limit !== null && (
            <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/60 dark:border-indigo-900/60 text-sm">
              <span className="text-slate-700 dark:text-slate-300">Current Core Quota</span>
              <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                {rateLimit.remaining} / {rateLimit.limit}
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="github-pat-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Personal Access Token
            </label>
            <input
              id="github-pat-input"
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="ghp_... or github_pat_..."
              autoComplete="off"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <a
              href="https://github.com/settings/tokens?type=beta"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 mt-2 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Create a read-only token on GitHub
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2.5 p-3 rounded-xl text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                  : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {hasToken ? (
              <button
                type="button"
                onClick={handleClear}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50 rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Remove Token
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={closeTokenModal}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl transition-colors shadow-sm"
              >
                {saving ? 'Verifying...' : 'Save & Verify'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
