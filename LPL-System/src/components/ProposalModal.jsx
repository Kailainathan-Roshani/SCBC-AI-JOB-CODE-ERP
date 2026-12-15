import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { FiX } from 'react-icons/fi';
import { DOC_FIELDS, STATUS_BADGE, lkr, fmtDate } from '../constants';

function FsFile({ proposalId, f }) {
  const [busy, setBusy] = useState(false);
  const open = async () => {
    const w = window.open('', '_blank');
    setBusy(true);
    try {
      const snaps = await Promise.all(
        Array.from({ length: f.chunks }, (_, i) => getDoc(doc(db, 'lpl_proposals', proposalId, 'files', `${f.fileId}_${i}`)))
      );
      const bin = atob(snaps.map((x) => x.data().data).join(''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: f.type }));
      if (w) w.location.href = url; else window.open(url, '_blank');
    } catch (e) {
      w?.close();
      alert('Could not open file: ' + e.message);
    } finally { setBusy(false); }
  };
  return <button type="button" className="link-btn doc-link" onClick={open}>{busy ? 'Opening…' : f.name}</button>;
}

const Item = ({ label, children, full }) => (
  <div className={full ? 'full' : ''} style={full ? { gridColumn: '1/-1' } : undefined}>
    <small>{label}</small>
    <p>{children || children === 0 ? children : '—'}</p>
  </div>
);
const Block = ({ title, children }) => (
  <div className="report-block"><h2>{title}</h2><div className="report-grid">{children}</div></div>
);

export default function ProposalModal({ proposal: p, onClose, onDelete }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  const c = p.client || {}, b = p.business || {}, l = p.loan || {}, i = p.income || {}, e = p.expenses || {}, s = p.summary || {}, info = p.proposalInfo || {};
  const docs = p.documents || {};

  return (
    <div className="modal-backdrop" onMouseDown={(ev) => ev.target === ev.currentTarget && onClose()}>
      <div className="glass report-paper modal" role="dialog" aria-modal="true">
        <button className="icon-btn close" onClick={onClose} aria-label="Close"><FiX /></button>
        <div className="report-title">
          <div>
            <span className="eyebrow">Proposal Details</span>
            <h1>{p.proposalNumber}</h1>
            <p>{p.clientName} · {p.loanType}</p>
          </div>
        </div>
        <div className="report-meta">
          <span>Status: <span className={`badge ${STATUS_BADGE[p.status] || 'muted'}`}>{p.status}</span></span>
          <span>Submitted: <b>{fmtDate(p.createdAt?.toDate?.())}</b></span>
          <span>Client ID: <b>{p.clientId}</b></span>
        </div>

        <Block title="A. Client Information">
          <Item label="Full Name">{c.fullName}</Item><Item label="NIC Number">{c.nic}</Item>
          <Item label="Date of Birth">{c.dob}</Item><Item label="Gender">{c.gender}</Item>
          <Item label="Contact Number">{c.contact}</Item><Item label="Email">{c.email}</Item>
          <Item label="Residential Address" full>{c.address}</Item>
        </Block>
        <Block title="B. Business Information">
          <Item label="Business Name">{b.name}</Item><Item label="Business Type">{b.type}</Item>
          <Item label="Registration Number">{b.registrationNumber}</Item><Item label="Start Date">{b.startDate}</Item>
          <Item label="Employees">{b.employees}</Item>
          <Item label="Business Address" full>{b.address}</Item>
        </Block>
        <Block title="C. Loan Details">
          <Item label="Loan Type">{l.type}</Item><Item label="Requested Amount">{lkr(l.amount)}</Item>
          <Item label="Preferred Bank">{l.preferredBank}</Item><Item label="Loan Period">{l.periodMonths ? `${l.periodMonths} months` : ''}</Item>
          <Item label="Repayment Method">{l.repaymentMethod}</Item>
          <Item label="Loan Purpose" full>{l.purpose}</Item>
        </Block>
        <Block title="D & E. Income and Expenses">
          <Item label="Business Income">{lkr(i.business)}</Item><Item label="Salary Income">{lkr(i.salary)}</Item>
          <Item label="Other Income">{lkr(i.other)}</Item><Item label="Total Monthly Income">{lkr(i.total)}</Item>
          <Item label="Rent">{lkr(e.rent)}</Item><Item label="Salary Expenses">{lkr(e.salary)}</Item>
          <Item label="Electricity & Water">{lkr(e.utilities)}</Item><Item label="Other Expenses">{lkr(e.other)}</Item>
          <Item label="Total Monthly Expenses">{lkr(e.total)}</Item>
        </Block>
        <Block title="F. Financial Summary">
          <Item label="Net Monthly Profit">{lkr(s.netProfit)}</Item>
          <Item label="Existing Monthly Loan Repayment">{lkr(s.existingRepayment)}</Item>
          <Item label="Available Repayment Capacity">{lkr(s.repaymentCapacity)}</Item>
        </Block>
        <Block title="G. Documents">
          {DOC_FIELDS.map((d) => (
            <div key={d.key}>
              <small>{d.label}</small>
              {(docs[d.key] || []).length
                ? docs[d.key].map((f, i) => f.url
                    ? <a key={f.path || i} className="doc-link" href={f.url} target="_blank" rel="noreferrer">{f.name}</a>
                    : f.provider === 'firestore'
                      ? <FsFile key={f.fileId} proposalId={p.id} f={f} />
                      : <span key={i} className="doc-link muted">{f.name} (not uploaded)</span>)
                : <p>—</p>}
            </div>
          ))}
        </Block>
        <Block title="H. Proposal Information">
          <Item label="Prepared By">{info.preparedBy}</Item><Item label="Prepared Date">{info.preparedDate}</Item>
          <Item label="Employee Remarks" full>{info.remarks}</Item>
        </Block>
        {onDelete && (
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: '1rem' }}>
            <button type="button" className="btn btn-danger" onClick={() => onDelete(p)}>Delete Proposal</button>
          </div>
        )}
      </div>
    </div>
  );
}