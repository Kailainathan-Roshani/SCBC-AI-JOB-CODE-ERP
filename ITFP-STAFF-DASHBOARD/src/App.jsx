import React, { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { ensureSeeds } from './lib/db.js';
import Dashboard from './pages/Dashboard.jsx';
import Customers from './pages/Customers.jsx';
import CustomerHistory from './pages/CustomerHistory.jsx';
import NewFiling from './pages/NewFiling.jsx';
import FilingForm from './pages/FilingForm.jsx';
import { TaxCalculations, DocumentsOverview, HistoryIndex } from './pages/Lists.jsx';
import Reports from './pages/Reports.jsx';
import SettingsPage from './pages/Settings.jsx';

export default function App() {
  const [err, setErr] = useState(null);
  useEffect(() => { ensureSeeds().catch((e) => setErr(e.message)); }, []);
  return (
    <>
      {err && <div className="notice" style={{ margin: 12 }}>Firebase connection problem: {err}. Check .env and that the emulators/Firestore are reachable.</div>}
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:tin" element={<CustomerHistory />} />
          <Route path="new" element={<NewFiling />} />
          <Route path="filings/:id" element={<FilingForm />} />
          <Route path="tax" element={<TaxCalculations />} />
          <Route path="documents" element={<DocumentsOverview />} />
          <Route path="history" element={<HistoryIndex />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<div className="empty">Page not found. <Link to="/">Go to dashboard</Link></div>} />
        </Route>
      </Routes>
    </>
  );
}
