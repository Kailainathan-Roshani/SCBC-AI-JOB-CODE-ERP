import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMenu } from 'react-icons/fi';
import { isFirebaseConfigured } from '../../firebase';

interface TopbarProps {
  onToggleSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleSidebar }) => {
  const [online, setOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <header className="topbar">
      <div className="container">
        <button
          type="button"
          className="menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle navigation menu"
        >
          <FiMenu />
        </button>

        <Link to="/" className="brand">
          <div className="brand-mark" aria-hidden="true">
            EAR
          </div>
          <div className="brand-text">
            <strong>EAR</strong>
            <small>External Audit Report</small>
          </div>
        </Link>

        <div className="nav row">
          <div
            className="top-status"
            title={
              !isFirebaseConfigured
                ? 'Running in local browser storage mode (no .env)'
                : online
                ? 'Connected to Firestore'
                : 'Offline'
            }
          >
           
          </div>
        </div>
      </div>
    </header>
  );
};
