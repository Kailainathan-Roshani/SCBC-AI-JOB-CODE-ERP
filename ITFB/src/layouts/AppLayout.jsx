import { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppLayout({ title, subtitle, metrics, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="scbc-app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        metrics={metrics}
      />

      <div className="scbc-main-wrapper">
        <Topbar
          title={title}
          subtitle={subtitle}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <main className="scbc-content">{children}</main>
      </div>
    </div>
  );
}
