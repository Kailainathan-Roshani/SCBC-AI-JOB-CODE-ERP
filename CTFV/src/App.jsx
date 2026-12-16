import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import FlashMessages from './components/FlashMessages';
import ConfirmDialog from './components/ConfirmDialog';
import DocumentPreviewModal from './components/DocumentPreviewModal';
import DashboardPage from './pages/DashboardPage';
import CompaniesPage from './pages/CompaniesPage';
import ClientsPage from './pages/ClientsPage';
import VatRegistrationPage from './pages/VatRegistrationPage';
import SalesPage from './pages/SalesPage';
import PurchasesPage from './pages/PurchasesPage';
import VatCalculationPage from './pages/VatCalculationPage';
import VatReturnsPaymentsPage from './pages/VatReturnsPaymentsPage';
import ReportsDocumentsPage from './pages/ReportsDocumentsPage';

function ModuleRouter() {
  const { activeModule } = useApp();

  switch (activeModule) {
    case 'companies':
      return <CompaniesPage />;
    case 'clients':
      return <ClientsPage />;
    case 'vat-registration':
      return <VatRegistrationPage />;
    case 'sales':
      return <SalesPage />;
    case 'purchases':
      return <PurchasesPage />;
    case 'vat-calculation':
      return <VatCalculationPage />;
    case 'vat-returns':
      return <VatReturnsPaymentsPage />;
    case 'reports':
      return <ReportsDocumentsPage />;
    case 'dashboard':
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <ModuleRouter />
      </Layout>
      <FlashMessages />
      <ConfirmDialog />
      <DocumentPreviewModal />
    </AppProvider>
  );
}
