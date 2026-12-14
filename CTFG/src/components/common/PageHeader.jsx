import { ChevronRight } from 'lucide-react';

export default function PageHeader({ breadcrumbs = [], title, subtitle, count, actions }) {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <nav className="ctfg-breadcrumbs" aria-label="Breadcrumb">
        <span>CTFG System</span>
        {breadcrumbs.map((crumb, idx) => (
          <span key={crumb} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ChevronRight size={13} style={{ opacity: 0.5 }} />
            <span className={idx === breadcrumbs.length - 1 ? 'current' : ''}>{crumb}</span>
          </span>
        ))}
      </nav>

      <div className="ctfg-page-header">
        <div>
          <div className="row" style={{ gap: '0.65rem' }}>
            <h1 style={{ margin: 0 }}>{title}</h1>
            {typeof count === 'number' && <span className="badge cyan mono">{count} Records</span>}
          </div>
          {subtitle && <p style={{ margin: '0.35rem 0 0' }}>{subtitle}</p>}
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>
    </div>
  );
}

