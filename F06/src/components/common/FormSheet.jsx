import React from 'react';
import { computeCapital, shareholderAllocationSummary } from '../../utils/calculations';
import { formatDate, formatFileSize, formatLKR, formatNumber } from '../../utils/display';

export default function FormSheet({ bundle }) {
  const figures = computeCapital({
    shareIssue: bundle?.shareIssue,
    allocations: bundle?.allocations,
    previousStatedCapital: bundle?.capital?.previousStatedCapital || 0,
  });
  const holders = shareholderAllocationSummary(bundle?.shareholders || [], bundle?.allocations || [], figures.price);
  const company = bundle?.company || {};
  const issue = bundle?.shareIssue || {};

  return (
    <div className="preview-frame form-sheet" style={{ height: 'auto', minHeight: '60vh', overflow: 'auto', padding: '1.4rem 1.5rem' }}>
      <div className="eyebrow" style={{ color: '#059669' }}>Registrar of Companies · Sri Lanka</div>
      <h2>Form 06 — Notice of Issue of Shares</h2>
      <p>
        Reference {bundle?.application?.referenceNumber || 'Draft'} · Status {bundle?.application?.status || 'Draft'}
        <br />
        Companies Act No. 7 of 2007
      </p>

      <h3>1. Company</h3>
      <table>
        <tbody>
          <tr><th>Company name</th><td>{company.companyName || '—'}</td></tr>
          <tr><th>Registration number</th><td>{company.registrationNumber || '—'}</td></tr>
          <tr><th>Company type</th><td>{company.companyType || '—'}</td></tr>
          <tr><th>Incorporation date</th><td>{formatDate(company.incorporationDate)}</td></tr>
          <tr><th>Registered address</th><td>{company.companyAddress || '—'}</td></tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: '1.2rem' }}>2. Issue of shares</h3>
      <table>
        <tbody>
          <tr><th>Issue date</th><td>{formatDate(issue.shareIssueDate)}</td></tr>
          <tr><th>Type of shares</th><td>{issue.shareType || '—'}</td></tr>
          <tr><th>Total shares issued</th><td>{formatNumber(issue.totalSharesIssued)}</td></tr>
          <tr><th>Share value</th><td>{formatLKR(issue.shareValue)}</td></tr>
          <tr><th>Issue reason</th><td>{issue.issueReason || '—'}</td></tr>
          <tr><th>Declared issue value</th><td>{formatLKR(figures.newlyIssuedShareValue)}</td></tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: '1.2rem' }}>3. Allottees</h3>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>NIC / Passport</th>
            <th>Address</th>
            <th>Contact</th>
            <th>Shares</th>
            <th>Consideration</th>
          </tr>
        </thead>
        <tbody>
          {holders.length === 0 ? (
            <tr><td colSpan={6}>No shareholders recorded.</td></tr>
          ) : holders.map((holder) => (
            <tr key={holder.id}>
              <td>{holder.fullName}</td>
              <td>{holder.nicOrPassport}</td>
              <td>{holder.address}</td>
              <td>{[holder.phone, holder.email].filter(Boolean).join(' · ') || '—'}</td>
              <td>{formatNumber(holder.shares)}</td>
              <td>{formatLKR(holder.consideration)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginTop: '1.2rem' }}>4. Allocation lines</h3>
      <table>
        <thead>
          <tr>
            <th>Shareholder</th>
            <th>Shares</th>
            <th>Type</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {(bundle?.allocations || []).length === 0 ? (
            <tr><td colSpan={4}>No allocations recorded.</td></tr>
          ) : bundle.allocations.map((row) => (
            <tr key={row.id}>
              <td>{row.shareholderName || holders.find((item) => item.id === row.shareholderId)?.fullName || '—'}</td>
              <td>{formatNumber(row.sharesAllocated)}</td>
              <td>{row.shareType}</td>
              <td>{formatDate(row.allocationDate)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginTop: '1.2rem' }}>5. Stated capital</h3>
      <table>
        <tbody>
          <tr><th>Previous stated capital</th><td>{formatLKR(figures.previousStatedCapital)}</td></tr>
          <tr><th>Newly issued share value</th><td>{formatLKR(figures.newlyIssuedShareValue)}</td></tr>
          <tr><th>Total new capital</th><td>{formatLKR(figures.totalNewCapital)}</td></tr>
          <tr><th>Updated stated capital</th><td>{formatLKR(figures.updatedStatedCapital)}</td></tr>
        </tbody>
      </table>

      <h3 style={{ marginTop: '1.2rem' }}>6. Documents</h3>
      <ul>
        {(bundle?.documents || []).length === 0 && <li>No documents uploaded.</li>}
        {(bundle?.documents || []).map((doc) => (
          <li key={doc.id}>{doc.category}: {doc.fileName} ({formatFileSize(doc.fileSize)})</li>
        ))}
      </ul>
    </div>
  );
}
