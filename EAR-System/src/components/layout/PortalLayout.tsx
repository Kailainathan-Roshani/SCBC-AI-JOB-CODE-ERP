import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Flash } from '../ui/Flash';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { WizardNavContext, WizardNavState } from './WizardNav';

export const PortalLayout: React.FC = () => {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 860 : false
  );
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  const [nav, setNav] = useState<WizardNavState | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)');
    const update = () => {
      setIsMobile(media.matches);
      if (!media.matches) {
        setSidebarOpen(false);
      }
    };
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return (
    <WizardNavContext.Provider value={{ nav, setNav }}>
    <div className="app-frame">
      <Topbar
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      <div className="portal">
        <Sidebar
          isOpen={isMobile && sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <main className="main">
          <Flash />
          <Outlet />
        </main>
      </div>
      <Footer />
    </div>
    </WizardNavContext.Provider>
  );
};