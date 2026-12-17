import React from 'react';
import { Building2, Calculator, CheckCircle2, FileText, Users } from 'lucide-react';
import { useForm06 } from '../../context/Form06Context';
import { formatLKR, formatNumber } from '../../utils/display';

export default function Dashboard() {
  const { bundle, applications, submissions, completedCount, progressPercent, figures, goToStep } = useForm06();
  const status = bundle.application?.status || 'Draft';

  return (
    <div className="grid reveal">
      <section className="glass" style={{ padding: '1.5rem' }}>
        <div className="row between">
          <div>
            <div className="eyebrow">FORM 06 – Notice of Issue of Shares</div>
            <h2 style={{ margin: '.25rem 0' }}>Filing Dashboard</h2>
            <p style={{ margin: 0 }}>{bundle.company?.companyName || 'No company selected'}</p>
          </div>
          <span className={`badge ${status === 'Submitted' ? 'ok' : 'gold'}`}>{status}</span>
        </div>
      </section>

      <div className="grid g4">
        <div className="glass">
          <span className="card-icon"><Building2 size={20} /></span>
          <div className="stat">{bundle.company?.companyName ? 'Saved' : 'Pending'}<small>Company details</small></div>
        </div>
        <div className="glass">
          <span className="card-icon"><Users size={20} /></span>
          <div className="stat">{bundle.shareholders.length}<small>Shareholders</small></div>
        </div>
        <div className="glass">
          <span className="card-icon"><Calculator size={20} /></span>
          <div className="stat">{formatLKR(figures.updatedStatedCapital)}<small>Updated stated capital</small></div>
        </div>
        <div className="glass">
          <span className="card-icon"><FileText size={20} /></span>
          <div className="stat">{applications.length}<small>Saved notices</small></div>
        </div>
      </div>

      <div className="grid g2">
        <section className="glass">
          <div className="row between" style={{ marginBottom: '.75rem' }}>
            <h3 style={{ margin: 0 }}>Filing progress</h3>
            <span className="pill">{progressPercent}%</span>
          </div>
          <div className="progress"><div style={{ width: `${progressPercent}%` }} /></div>
          <p style={{ marginTop: '.75rem' }}>{completedCount} of 8 sections completed</p>
          <button type="button" className="btn btn-gold btn-sm" onClick={() => goToStep(0)}>Continue filing</button>
        </section>

        <section className="glass">
          <h3>Notice summary</h3>
          <div className="row between"><span className="muted">Reference</span><strong>{bundle.application?.referenceNumber || 'New Notice'}</strong></div>
          <div className="row between"><span className="muted">Shares issued</span><strong>{formatNumber(figures.issuedShares)}</strong></div>
          <div className="row between"><span className="muted">Shares allocated</span><strong>{formatNumber(figures.totalAllocated)}</strong></div>
          <div className="row between"><span className="muted">Submissions</span><strong>{submissions.length}</strong></div>
        </section>
      </div>

      <section className="glass">
        <div className="row" style={{ marginBottom: '.75rem' }}>
          <CheckCircle2 size={18} color="var(--emerald)" />
          <h3 style={{ margin: 0 }}>Current filing checklist</h3>
        </div>
        <ul className="checklist">
          <li>Company details: {bundle.company ? 'Complete' : 'Pending'}</li>
          <li>Share issue: {bundle.shareIssue ? 'Saved' : 'Pending'}</li>
          <li>Shareholders: {bundle.shareholders.length ? `${bundle.shareholders.length} added` : 'Pending'}</li>
          <li>Allocations: {bundle.allocations.length ? `${bundle.allocations.length} added` : 'Pending'}</li>
          <li>Documents: {bundle.documents.length ? `${bundle.documents.length} uploaded` : 'Pending'}</li>
        </ul>
      </section>
    </div>
  );
}
