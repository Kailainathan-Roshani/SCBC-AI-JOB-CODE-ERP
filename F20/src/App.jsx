import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import PortalLayout from './layouts/PortalLayout.jsx';
import { F20Routes } from './module.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PortalLayout />}>
          <Route path="/f20/*" element={<F20Routes />} />
          <Route path="/" element={<Navigate to="/f20" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/f20" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
