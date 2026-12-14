import React from 'react';
import { Form15Provider, useForm15 } from './context/Form15Context';
import { isFirebaseConfigured, missingFirebaseKeys } from './firebase/config';
import Topbar from './components/layout/Topbar';
import Sidebar from './components/layout/Sidebar';
import ModuleHeader from './components/layout/ModuleHeader';
import FlashMessages from './components/common/FlashMessages';
import SavedFilingsModal from './components/common/SavedFilingsModal';
import DashboardPage from './pages/DashboardPage';

import CompanyDetailsModule from './modules/CompanyDetailsModule';
import ShareCapitalModule from './modules/ShareCapitalModule';
import ShareholdersModule from './modules/ShareholdersModule';
import DirectorsSecretaryModule from './modules/DirectorsSecretaryModule';
import AuditorAccountingModule from './modules/AuditorAccountingModule';
import AgmDetailsModule from './modules/AgmDetailsModule';
import BeneficialOwnershipModule from './modules/BeneficialOwnershipModule';
import AttachmentsModule from './modules/AttachmentsModule';
import DeclarationModule from './modules/DeclarationModule';
import ReviewSubmitModule from './modules/ReviewSubmitModule';
import PaymentModule from './modules/PaymentModule';
import SubmissionConfirmationModule from './modules/SubmissionConfirmationModule';

const MODULE_COMPONENTS = [
  CompanyDetailsModule,
  ShareCapitalModule,
  ShareholdersModule,
  DirectorsSecretaryModule,
  AuditorAccountingModule,
  AgmDetailsModule,
  BeneficialOwnershipModule,
  AttachmentsModule,
  DeclarationModule,
  ReviewSubmitModule,
  PaymentModule,
  SubmissionConfirmationModule,
];

function Form15Workspace() {
  const { activeView, activeStep, loading, error } = useForm15();
  const ActiveModule = MODULE_COMPONENTS[activeStep] || CompanyDetailsModule;

  return (
    <>
      <Topbar />
      <FlashMessages />
      <SavedFilingsModal />

      <div className="portal">
        <Sidebar />

        <main className="main">
          {!isFirebaseConfigured && (
            <div className="notice no-print" role="alert">
              <strong>Firebase Configuration Required:</strong> Add{' '}
              <code>VITE_FIREBASE_API_KEY</code>, <code>VITE_FIREBASE_PROJECT_ID</code>,{' '}
              <code>VITE_FIREBASE_STORAGE_BUCKET</code>, and <code>VITE_FIREBASE_APP_ID</code> in{' '}
              <code>.env</code> to persist records to Cloud Firestore and Firebase Storage. (Missing:{' '}
              {missingFirebaseKeys.join(', ')})
            </div>
          )}

          {error && (
            <div className="alert-bad no-print" role="alert">
              {error}
            </div>
          )}

          {activeView === 'form' && <ModuleHeader />}

          {loading ? (
            <div className="glass" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
              <div className="row" style={{ justifyContent: 'center', gap: '.75rem' }}>
                <span className="spinner" />
                <span>Loading Form 15 Annual Return from Firestore...</span>
              </div>
            </div>
          ) : activeView === 'dashboard' ? (
            <DashboardPage />
          ) : (
            <ActiveModule />
          )}

          <footer className="footer no-print">
            <div className="row between">
              <span className="foot-brand">
                <strong>FORM 15</strong> &mdash; Company Annual Return Management System
              </span>
              <span>Cloud Firestore &amp; Firebase Storage Enabled</span>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}

export default function App() {
  return (
    <Form15Provider>
      <Form15Workspace />
    </Form15Provider>
  );
}
