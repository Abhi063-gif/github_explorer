import React, { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { TokenSettingsModal } from '../common/TokenSettingsModal';
import { CompareTray } from '../repository/CompareTray';

export const Layout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header toggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen} />

      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24">
          {children}
        </main>
      </div>

      <CompareTray />
      <TokenSettingsModal />
    </div>
  );
};
