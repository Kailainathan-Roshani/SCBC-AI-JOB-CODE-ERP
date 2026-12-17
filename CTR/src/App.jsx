import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import CTRModule from './modules/ctr';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch() {
    // Error handled cleanly via fallback UI
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ctr-shell d-flex align-items-center justify-content-center p-4">
          <div className="ctr-card" style={{ maxWidth: '520px', width: '100%' }}>
            <h2 className="h5 fw-bold text-warning mb-2">CTR Module Error</h2>
            <p className="small mb-3" style={{ color: '#cbd5e1' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              className="btn ctr-btn-gold btn-sm"
              onClick={() => window.location.assign('/')}
            >
              Return to CTR Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function CTRSessionGate() {
  const { loading, user, error } = useAuth();

  if (loading) {
    return (
      <div className="ctr-shell d-flex align-items-center justify-content-center p-4">
        <div className="text-center">
          <div className="spinner-border text-warning mb-3" role="status" />
          <div className="small" style={{ color: '#cbd5e1' }}>
            Preparing CTR Workspace...
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="ctr-shell d-flex align-items-center justify-content-center p-4">
        <div className="ctr-skyline-layer" aria-hidden="true" />
        <div className="ctr-card position-relative" style={{ maxWidth: '540px', width: '100%', zIndex: 1 }}>
          <span className="ctr-brand-code mb-3">CTR</span>
          <h2 className="h5 fw-bold text-white mb-2">Authorized Session Required</h2>
          <p className="small mb-0" style={{ color: '#cbd5e1' }}>
            {error || 'No authorized Staff or Admin session is active for Corporate Tax Registration.'}
          </p>
        </div>
      </div>
    );
  }

  return <CTRModule basePath="" withLayout />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <CTRSessionGate />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
