import { Navigate, Route, Routes } from 'react-router-dom';
import './styles/layout.css';
import Footer from './components/Footer';
import Header from './components/Header';
import FormReview from './pages/FormReview';
import ReportView from './pages/ReportView';
import ReviewDashboard from './pages/ReviewDashboard';
import ReviewDetail from './pages/ReviewDetail';
import SubmitSuccess from './pages/SubmitSuccess';
import VprForm from './pages/VprForm';

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<VprForm />} />
          <Route path="/form" element={<VprForm />} />
          <Route path="/form/review" element={<FormReview />} />
          <Route path="/form/success/:code" element={<SubmitSuccess />} />
          <Route path="/review" element={<ReviewDashboard />} />
          <Route path="/review/:id" element={<ReviewDetail />} />
          <Route path="/report/:id" element={<ReportView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
