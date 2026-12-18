import React, { createContext, useContext, useReducer, useEffect } from 'react';

const STORAGE_KEY = 'github-explorer-bookmarks';
const BookmarkContext = createContext();

const loadInitialBookmarks = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const bookmarkReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_BOOKMARK': {
      if (!action.payload?.id) return state;
      if (state.some((b) => b.id === action.payload.id)) return state;
      return [
        { ...action.payload, dateAdded: new Date().toISOString() },
        ...state,
      ];
    }
    case 'REMOVE_BOOKMARK':
      return state.filter((bookmark) => bookmark.id !== action.payload.id);
    case 'ADD_NOTE':
      return state.map((bookmark) =>
        bookmark.id === action.payload.id
          ? { ...bookmark, note: action.payload.note }
          : bookmark
      );
    case 'SET_TAGS':
      return state.map((bookmark) =>
        bookmark.id === action.payload.id
          ? { ...bookmark, tags: action.payload.tags }
          : bookmark
      );
    case 'IMPORT_BOOKMARKS': {
      const incoming = Array.isArray(action.payload) ? action.payload : [];
      const existingIds = new Set(state.map((b) => b.id));
      const merged = [...state];
      incoming.forEach((item) => {
        if (item?.id && item?.full_name && !existingIds.has(item.id)) {
          existingIds.add(item.id);
          merged.push({
            ...item,
            dateAdded: item.dateAdded || new Date().toISOString(),
          });
        }
      });
      return merged;
    }
    case 'CLEAR_BOOKMARKS':
      return [];
    default:
      return state;
  }
};

export const BookmarkProvider = ({ children }) => {
  const [bookmarks, dispatch] = useReducer(
    bookmarkReducer,
    [],
    loadInitialBookmarks
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookmarks]);

  const addBookmark = (repository) => {
    dispatch({ type: 'ADD_BOOKMARK', payload: repository });
  };

  const removeBookmark = (repository) => {
    dispatch({ type: 'REMOVE_BOOKMARK', payload: repository });
  };

  const isBookmarked = (repository) => {
    if (!repository?.id) return false;
    return bookmarks.some((bookmark) => bookmark.id === repository.id);
  };

  const addNote = (repositoryId, note) => {
    dispatch({ type: 'ADD_NOTE', payload: { id: repositoryId, note } });
  };

  const setBookmarkTags = (repositoryId, tags) => {
    const cleanTags = Array.from(
      new Set((tags || []).map((t) => t.trim()).filter(Boolean))
    ).slice(0, 6);
    dispatch({ type: 'SET_TAGS', payload: { id: repositoryId, tags: cleanTags } });
  };

  const importBookmarks = (items) => {
    dispatch({ type: 'IMPORT_BOOKMARKS', payload: items });
  };

  const clearBookmarks = () => {
    dispatch({ type: 'CLEAR_BOOKMARKS' });
  };

  return (
    <BookmarkContext.Provider
      value={{
        bookmarks,
        addBookmark,
        removeBookmark,
        isBookmarked,
        addNote,
        setBookmarkTags,
        importBookmarks,
        clearBookmarks,
      }}
    >
      {children}
    </BookmarkContext.Provider>
  );
};

export const useBookmarks = () => {
  const context = useContext(BookmarkContext);
  if (!context) {
    throw new Error('useBookmarks must be used within BookmarkProvider');
  }
  return context;
};
