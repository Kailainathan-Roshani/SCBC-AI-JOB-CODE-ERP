import React from 'react';
import FilingsModal from './components/common/FilingsModal';
import FlashMessages from './components/common/FlashMessages';
import Dashboard from './components/common/Dashboard';
import ModuleHeader from './components/layout/ModuleHeader';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import { Form06Provider, useForm06 } from './context/Form06Context';
import { isFirebaseConfigured, missingFirebaseKeys } from './firebase/config';
import CompanyDetailsModule from './modules/CompanyDetailsModule';
import DocumentsModule from './modules/DocumentsModule';
import FormGenerationModule from './modules/FormGenerationModule';
import ReportsModule from './modules/ReportsModule';
import ShareAllocationModule from './modules/ShareAllocationModule';
import ShareCapitalModule from './modules/ShareCapitalModule';
import ShareIssueModule from './modules/ShareIssueModule';
import ShareholdersModule from './modules/ShareholdersModule';

const MODULES = [
  CompanyDetailsModule,
  ShareIssueModule,
  ShareholdersModule,
  ShareAllocationModule,
  ShareCapitalModule,
  DocumentsModule,
  FormGenerationModule,
  ReportsModule,
];

function Workspace() {
  const { activeStep, loading, error } = useForm06();
  const ActiveModule = activeStep === -1 ? Dashboard : (MODULES[activeStep] || CompanyDetailsModule);

  return (
    <>
      <Topbar />
      <FlashMessages />
      <FilingsModal />
      <div className="portal">
        <Sidebar />
        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice no-print" role="alert">
              Firebase is not configured. Add {missingFirebaseKeys.join(', ')} in <code>.env</code> to save records in Cloud Firestore and files in Firebase Storage.
            </div>
          )}
          {error && <div className="notice no-print" role="alert">{error}</div>}
          {loading ? (
            <div className="glass" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <div className="row" style={{ justifyContent: 'center' }}>
                <span className="spinner" />
                <span>Loading Form 06 records…</span>
              </div>
              <div className="progress" style={{ marginTop: '1rem' }}><div style={{ width: '45%' }} /></div>
            </div>
          ) : (
            <>
              <ModuleHeader />
              <ActiveModule />
            </>
          )}
          <footer className="footer no-print">
            <div className="row between">
              <span className="foot-brand">Form 06 · Notice of Issue of Shares</span>
              <span>Companies Act No. 7 of 2007 · Sri Lanka</span>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}

export default function App() {
  return (
    <Form06Provider>
      <Workspace />
    </Form06Provider>
  );
}
