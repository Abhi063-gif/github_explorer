import React, { useState, useEffect } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { TokenSettingsModal } from '../common/TokenSettingsModal';
import { CommandPalette } from '../common/CommandPalette';
import { CompareTray } from '../repository/CompareTray';
import { useLocalStorage } from '../../hooks/useLocalStorage';

export const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [darkMode, setDarkMode] = useLocalStorage('gh-explorer-dark', false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const toggleDark = () => setDarkMode((prev) => !prev);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        toggleSidebar={toggleSidebar}
        sidebarOpen={sidebarOpen}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        darkMode={darkMode}
        onToggleDark={toggleDark}
      />

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24">
          {children}
        </main>
      </div>

      <CompareTray />
      <TokenSettingsModal />
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onToggleDark={toggleDark}
      />
    </div>
  );
};
