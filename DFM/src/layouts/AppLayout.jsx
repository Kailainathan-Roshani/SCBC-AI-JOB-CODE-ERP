import { useState } from 'react';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';

export default function AppLayout({ title, subtitle, kpis, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="scbc-app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        kpis={kpis}
      />

      <div className="scbc-main-wrapper">
        <Header
          title={title}
          subtitle={subtitle}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <main className="scbc-content">{children}</main>
      </div>
    </div>
  );
}
