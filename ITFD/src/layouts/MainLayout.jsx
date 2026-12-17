import React, { useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import FirebaseNoticeBanner from '../components/FirebaseNoticeBanner';

function getHeaderMeta(pathname, basePath) {
  const cleanBase = String(basePath || '').replace(/\/+$/, '');
  const rel = cleanBase && pathname.startsWith(cleanBase)
    ? pathname.slice(cleanBase.length)
    : pathname;
  const normalized = rel.replace(/^\/+/, '');

  if (!normalized) {
    return {
      title: 'ITFD Dashboard',
      subtitle: 'All Company Directors — Real-time overview & recent applications',
    };
  }
  if (normalized === 'applications/new') {
    return {
      title: 'New ITFD Application',
      subtitle: 'Five-step Director Income Tax File application wizard',
    };
  }
  if (normalized.endsWith('/edit')) {
    return {
      title: 'Edit ITFD Application',
      subtitle: 'Update draft or correction-required application details',
    };
  }
  if (normalized.startsWith('applications/') && normalized !== 'applications') {
    return {
      title: 'Application Details',
      subtitle: 'Full record view, document verification, payment & audit history',
    };
  }
  if (normalized === 'applications') {
    return {
      title: 'Application Management',
      subtitle: 'Search, filter, edit, submit, and manage ITFD applications',
    };
  }
  if (normalized === 'review') {
    return {
      title: 'Review & Verification',
      subtitle: 'Admin verification queue and correction return workflow',
    };
  }
  if (normalized === 'corrections') {
    return {
      title: 'Corrections Required',
      subtitle: 'Applications returned for amendment and resubmission',
    };
  }
  if (normalized === 'ramis') {
    return {
      title: 'RAMIS Tracking',
      subtitle: 'Manual RAMIS submission and completion recording',
    };
  }
  if (normalized === 'completed') {
    return {
      title: 'Completed Applications',
      subtitle: 'Finalized ITFD director filings and completion archive',
    };
  }
  if (normalized === 'documents') {
    return {
      title: 'Document Management',
      subtitle: 'Supporting document files and checklist readiness across applications',
    };
  }
  if (normalized === 'activity') {
    return {
      title: 'Activity History',
      subtitle: 'Immutable Firestore audit log of all ITFD actions',
    };
  }
  if (normalized === 'reports') {
    return {
      title: 'ITFD Operational Reports',
      subtitle: 'Live Firestore analytics, intake trends, and fee summaries',
    };
  }
  return {
    title: 'ITFD Dashboard',
    subtitle: 'All Company Directors',
  };
}

export default function MainLayout({ basePath = '' }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const headerMeta = useMemo(
    () => getHeaderMeta(location.pathname, basePath),
    [location.pathname, basePath]
  );

  return (
    <div className="itfd-shell">
      <Sidebar
        basePath={basePath}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="itfd-main-wrapper">
        <Header
          title={headerMeta.title}
          subtitle={headerMeta.subtitle}
          basePath={basePath}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
        <main className="itfd-content container-fluid">
          <FirebaseNoticeBanner />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
