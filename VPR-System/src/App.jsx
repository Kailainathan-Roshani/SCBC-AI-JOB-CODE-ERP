import { useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import './styles/layout.css';
import './styles/portal.css';
import Footer from './components/Footer';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import FormReview from './pages/FormReview';
import ReportView from './pages/ReportView';
import ReviewDashboard from './pages/ReviewDashboard';
import ReviewDetail from './pages/ReviewDetail';
import SubmitSuccess from './pages/SubmitSuccess';
import VprForm from './pages/VprForm';

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <Header menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((v) => !v)} />
      <div className="portal">
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div className="portal-col">
          <main className="portal-main">
            <Routes>
              <Route path="/" element={<Navigate to="/review" replace />} />
              <Route path="/form" element={<VprForm />} />
              <Route path="/form/review" element={<FormReview />} />
              <Route path="/form/success/:code" element={<SubmitSuccess />} />
              <Route path="/review" element={<ReviewDashboard />} />
              <Route path="/review/:id" element={<ReviewDetail />} />
              <Route path="/report/:id" element={<ReportView />} />
              <Route path="*" element={<Navigate to="/review" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
}