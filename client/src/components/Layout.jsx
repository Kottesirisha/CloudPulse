import { useEffect, useState } from 'react';
import { healthApi } from '../services/api.js';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';

export default function Layout({ title, subtitle, actions, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dbStatus, setDbStatus] = useState(null);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then((res) => {
        if (active) setDbStatus(res.database === 'connected' ? 'connected' : 'offline');
      })
      .catch(() => {
        if (active) setDbStatus('offline');
      });
    return () => {
      active = false;
    };
  }, [title]);

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          title={title}
          subtitle={subtitle}
          actions={actions}
          dbStatus={dbStatus}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
