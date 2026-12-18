import React from 'react';
import { HashRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { BookmarkProvider } from './context/BookmarkContext';
import { RateLimitProvider } from './context/RateLimitContext';
import { CompareProvider } from './context/CompareContext';
import { Layout } from './components/layout/Layout';
import { Dashboard } from './pages/Dashboard';
import { Bookmarks } from './pages/Bookmarks';
import { Compare } from './pages/Compare';
import { RepositoryDetail } from './pages/RepositoryDetail';
import { UserProfile } from './pages/UserProfile';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import './styles/index.css';

function NotFoundPage() {
  return (
    <div className="text-center py-20">
      <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-2">404</h1>
      <p className="text-slate-600 dark:text-slate-400 mb-6">
        The page you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        to="/"
        className="inline-flex items-center px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
      >
        Back to Explore
      </Link>
    </div>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <RateLimitProvider>
        <BookmarkProvider>
          <CompareProvider>
            <Router>
              <Layout>
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/bookmarks" element={<Bookmarks />} />
                  <Route path="/compare" element={<Compare />} />
                  <Route path="/repo/:owner/:name" element={<RepositoryDetail />} />
                  <Route path="/user/:username" element={<UserProfile />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Layout>
            </Router>
          </CompareProvider>
        </BookmarkProvider>
      </RateLimitProvider>
    </ErrorBoundary>
  );
}

export default App;
