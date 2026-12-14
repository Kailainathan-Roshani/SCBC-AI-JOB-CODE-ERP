import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import LeftSidebar from './LeftSidebar';
import TopHeader from './TopHeader';
import ToastContainer from '../common/ToastContainer';
import { useApp } from '../../context/AppContext';

export default function MainLayout({ children }) {
  const { authState, firestoreError } = useApp();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="ctfg-shell">
      <LeftSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className={`ctfg-workspace ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <TopHeader
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          onToggleMobileSidebar={() => setMobileSidebarOpen((o) => !o)}
        />

        <main className="ctfg-workspace-main">
          {!authState.configured && (
            <div className="notice row between">
              <div className="row" style={{ gap: '0.6rem' }}>
                <AlertTriangle size={18} color="#EAB308" />
                <span>
                  <strong>Firebase Environment Not Configured:</strong> Copy <code>.env.example</code> to{' '}
                  <code>.env</code> with your Firebase credentials.
                </span>
              </div>
              <Link to="/settings" className="btn btn-sm">
                Setup Guide
              </Link>
            </div>
          )}

          {authState.configured && authState.authError && (
            <div className="notice row between">
              <div className="row" style={{ gap: '0.6rem' }}>
                <AlertTriangle size={18} color="#EAB308" />
                <span>
                  <strong>Firebase Auth Setup Required:</strong> {authState.authError}
                </span>
              </div>
              <Link to="/settings" className="btn btn-sm">
                View Guide
              </Link>
            </div>
          )}

          {authState.configured && !authState.authError && firestoreError && (
            <div className="notice row between">
              <div className="row" style={{ gap: '0.6rem' }}>
                <AlertTriangle size={18} color="#F87171" />
                <span>
                  <strong>Firestore Permission Notice:</strong> {firestoreError}
                </span>
              </div>
              <Link to="/settings" className="btn btn-sm">
                Rules Guide
              </Link>
            </div>
          )}

          {children}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}
