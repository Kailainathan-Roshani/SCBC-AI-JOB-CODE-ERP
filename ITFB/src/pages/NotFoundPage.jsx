import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';

export default function NotFoundPage({ metrics }) {
  return (
    <AppLayout
      title="Page Not Found"
      subtitle="ITFB Module Navigation"
      metrics={metrics}
    >
      <div className="scbc-panel p-5 text-center">
        <h2 className="fw-bold mb-2">404 — Route Not Found</h2>
        <p className="text-muted mb-4">
          The requested ITFB module path does not exist.
        </p>
        <Link
          to="/"
          className="btn btn-scbc-cyan d-inline-flex align-items-center gap-2"
        >
          <ArrowLeft size={16} />
          Return to ITFB Dashboard
        </Link>
      </div>
    </AppLayout>
  );
}
