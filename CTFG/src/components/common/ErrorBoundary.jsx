import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ padding: '4rem 0' }}>
          <div className="glass" style={{ maxWidth: 620, margin: '0 auto' }}>
            <h2 style={{ color: 'var(--bad)' }}>Application Rendering Error</h2>
            <p>
              An unexpected UI error occurred while rendering this module. Reload to restore the
              management console.
            </p>
            <div className="notice mono" style={{ wordBreak: 'break-word' }}>
              {this.state.error?.message || 'Unknown runtime error'}
            </div>
            <button
              type="button"
              className="btn btn-gold"
              onClick={() => window.location.reload()}
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
