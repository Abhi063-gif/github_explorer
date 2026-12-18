import React from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useBookmarks } from '../../context/BookmarkContext';

export const BookmarkButton = ({ repository }) => {
  const { isBookmarked, addBookmark, removeBookmark } = useBookmarks();
  const bookmarked = isBookmarked(repository);

  const toggle = (e) => {
    e.stopPropagation();
    bookmarked ? removeBookmark(repository) : addBookmark(repository);
  };

  return (
    <button
      type="button"
      aria-label={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
      title={bookmarked ? 'Remove bookmark' : 'Add bookmark'}
      onClick={toggle}
      className={`p-1.5 rounded-lg transition-colors ${
        bookmarked
          ? 'text-amber-500 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-950'
          : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {bookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
    </button>
  );
};
