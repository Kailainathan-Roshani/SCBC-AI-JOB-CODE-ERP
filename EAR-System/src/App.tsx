import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PortalLayout } from './components/layout/PortalLayout';
import { EarProvider } from './context/EarContext';
import { Dashboard } from './pages/Dashboard';
import { EarEdit } from './pages/EarEdit';
import { EarList } from './pages/EarList';
import { EarNew } from './pages/EarNew';
import { EarPrint } from './pages/EarPrint';
import { EarView } from './pages/EarView';

export const App: React.FC = () => {
  return (
    <EarProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/ear/:id/print" element={<EarPrint />} />

          <Route path="/" element={<PortalLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="ear" element={<EarList />} />
            <Route path="ear/new" element={<EarNew />} />
            <Route path="ear/:id/edit" element={<EarEdit />} />
            <Route path="ear/:id/view" element={<EarView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </EarProvider>
  );
};

export default App;
