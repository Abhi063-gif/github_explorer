import React, { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trash2,
  FileText,
  Download,
  Upload,
  Bookmark,
  ArrowUpDown,
} from 'lucide-react';
import { useBookmarks } from '../context/BookmarkContext';
import { RepositoryCard } from '../components/repository/RepositoryCard';
import { SearchBar } from '../components/filters/SearchBar';

export const Bookmarks = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const { bookmarks, removeBookmark, addNote, importBookmarks } = useBookmarks();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('dateAdded');
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [importStatus, setImportStatus] = useState('');

  const filteredBookmarks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = bookmarks.filter(
      (repo) =>
        repo.name?.toLowerCase().includes(q) ||
        repo.owner?.login?.toLowerCase().includes(q) ||
        repo.description?.toLowerCase().includes(q) ||
        repo.note?.toLowerCase().includes(q)
    );

    return [...list].sort((a, b) => {
      if (sortBy === 'stars') return (b.stargazers_count || 0) - (a.stargazers_count || 0);
      if (sortBy === 'name') return (a.name || '').localeCompare(b.name || '');
      return new Date(b.dateAdded || 0) - new Date(a.dateAdded || 0);
    });
  }, [bookmarks, searchQuery, sortBy]);

  const handleRepositoryClick = (repository) => {
    navigate(`/repo/${repository.owner.login}/${repository.name}`);
  };

  const openNoteModal = (repo) => {
    setSelectedRepo(repo);
    setNoteText(repo.note || '');
  };

  const handleSaveNote = (e) => {
    e.preventDefault();
    if (!selectedRepo) return;
    addNote(selectedRepo.id, noteText.trim());
    setSelectedRepo(null);
    setNoteText('');
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(bookmarks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `github-explorer-bookmarks-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('Invalid bookmark JSON format');
      importBookmarks(parsed);
      setImportStatus(`Imported bookmarks from ${file.name}.`);
    } catch {
      setImportStatus('Could not import file. Make sure it is a valid bookmarks JSON export.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Bookmarked Repositories
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {bookmarks.length} saved {bookmarks.length === 1 ? 'repository' : 'repositories'} stored
            locally in your browser
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          {bookmarks.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          )}
        </div>
      </div>

      {importStatus && (
        <div className="surface-card px-4 py-3 text-sm text-indigo-700 dark:text-indigo-300 bg-indigo-50/70 dark:bg-indigo-950/30">
          {importStatus}
        </div>
      )}

      {bookmarks.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 max-w-md">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search saved repos or notes..."
            />
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-400" />
            <select
              aria-label="Sort bookmarks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="dateAdded">Recently Added</option>
              <option value="stars">Most Stars</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </div>
        </div>
      )}

      {filteredBookmarks.length === 0 ? (
        <div className="surface-card text-center py-16 px-6">
          <div className="mx-auto w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center mb-4">
            <Bookmark className="w-7 h-7 text-slate-400" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            {bookmarks.length === 0 ? 'No bookmarks yet' : 'No matching bookmarks'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {bookmarks.length === 0
              ? 'Save interesting repositories from the Explore dashboard and attach private notes.'
              : 'Try adjusting your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBookmarks.map((repository) => (
            <RepositoryCard
              key={repository.id}
              repository={repository}
              onClick={handleRepositoryClick}
              footerExtra={
                <div
                  className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {repository.note && (
                    <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200">
                      {repository.note}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openNoteModal(repository)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {repository.note ? 'Edit Note' : 'Add Note'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBookmark(repository)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              }
            />
          ))}
        </div>
      )}

      {/* Note Modal */}
      {selectedRepo && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedRepo(null)}
        >
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
              Note for {selectedRepo.name}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              {selectedRepo.full_name}
            </p>
            <textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write why this repository is useful, architecture notes, or evaluation remarks..."
              className="w-full h-32 px-3.5 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                onClick={() => setSelectedRepo(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
