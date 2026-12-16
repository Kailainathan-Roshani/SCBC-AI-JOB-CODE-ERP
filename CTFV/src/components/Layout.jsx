import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import logoSvg from '../images/logo.svg';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', section: 'Overview' },
  { id: 'companies', label: 'Company Management', section: 'Core Registry' },
  { id: 'clients', label: 'Client Management', section: 'Core Registry' },
  { id: 'vat-registration', label: 'VAT Registration', section: 'Core Registry' },
  { id: 'sales', label: 'Sales Management', section: 'Transactions' },
  { id: 'purchases', label: 'Purchase Management', section: 'Transactions' },
  { id: 'vat-calculation', label: 'VAT Calculation', section: 'Tax & Compliance' },
  { id: 'vat-returns', label: 'VAT Return & Payment', section: 'Tax & Compliance' },
  { id: 'reports', label: 'Reports & Documents', section: 'Analytics & Files' },
];

export default function Layout({ children }) {
  const {
    activeModule,
    setActiveModule,
    companies,
    clients,
    vatRegistrations,
    sales,
    purchases,
    vatCalculations,
    vatReturns,
    documents,
    isFirebaseConfigured,
    firebaseError,
    loading,
  } = useApp();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const counts = {
    companies: companies.length,
    clients: clients.length,
    'vat-registration': vatRegistrations.length,
    sales: sales.length,
    purchases: purchases.length,
    'vat-calculation': vatCalculations.length,
    'vat-returns': vatReturns.filter(
      (r) => !['submitted', 'paid'].includes(String(r.status || '').toLowerCase())
    ).length,
    reports: documents.length,
  };

  const handleSelect = (id) => {
    setActiveModule(id);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sections = ['Overview', 'Core Registry', 'Transactions', 'Tax & Compliance', 'Analytics & Files'];

  return (
    <>
      <header className="topbar">
        <div className="container">
          <button
            type="button"
            className="menu-btn"
            aria-label="Toggle navigation"
            onClick={() => setSidebarOpen((s) => !s)}
          >
            ☰ Menu
          </button>

          <a
            href="#dashboard"
            className="brand"
            onClick={(e) => {
              e.preventDefault();
              handleSelect('dashboard');
            }}
          >
            <img src={logoSvg} alt="CTFV Logo" />
            <span className="brand-text">
              <strong>CTFV VAT SYSTEM</strong>
              <small>Sri Lanka Tax &amp; Compliance Portal</small>
            </span>
          </a>

          <div className="right row">
            {loading && (
              <span className="badge cyan">
                <span className="spinner" style={{ width: 11, height: 11, marginRight: 5 }} />
                Syncing Firestore
              </span>
            )}
            {!loading && isFirebaseConfigured && !firebaseError && (
              <span className="badge ok">● Firestore Live</span>
            )}
            {!isFirebaseConfigured && (
              <span className="badge warn">Firebase .env Required</span>
            )}
          </div>
        </div>
      </header>

      <div className="portal">
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Main Navigation">
          <div className="side-title">CTFV – VAT Portal</div>
          {sections.map((sectionName) => (
            <div key={sectionName}>
              <div className="label">{sectionName}</div>
              {NAV_ITEMS.filter((n) => n.section === sectionName).map((item) => {
                const count = counts[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sidebar-btn ${activeModule === item.id ? 'active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <span>{item.label}</span>
                    {typeof count === 'number' && count > 0 && (
                      <span className="pill">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice">
              <strong>Firebase Setup Needed:</strong> Copy <code>.env.example</code> to{' '}
              <code>.env</code> and provide your Firebase Web App credentials (
              <code>VITE_FIREBASE_*</code>) to persist records in Cloud Firestore &amp; Firebase
              Storage.
            </div>
          )}
          {firebaseError && (
            <div className="notice" style={{ borderColor: 'var(--bad)', color: 'var(--bad)' }}>
              <strong>Firebase Connection Issue:</strong> {firebaseError}
            </div>
          )}
          {children}
        </main>
      </div>
    </>
  );
}
