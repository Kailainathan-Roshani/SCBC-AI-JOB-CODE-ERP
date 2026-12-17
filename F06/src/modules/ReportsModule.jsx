import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Printer } from 'lucide-react';
import Field from '../components/common/Field';
import ModuleFooter from '../components/common/ModuleFooter';
import { useForm06 } from '../context/Form06Context';
import { shareholderAllocationSummary } from '../utils/calculations';
import { formatDate, formatDateTime, formatLKR, formatNumber } from '../utils/display';
import { exportReportWorkbook } from '../utils/excelExport';
import { downloadPdf, generateReportPdf } from '../utils/pdfGenerator';

function inRange(value, from, to) {
  const day = String(value || '').slice(0, 10);
  if (!day) return !from && !to;
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

export default function ReportsModule() {
  const { bundle, figures, submissions, applications, saving, goToStep, loadNotice, addFlash, registerSaveHandler } = useForm06();
  useEffect(() => registerSaveHandler(() => {
    addFlash('Reports read the saved notice. Change a section and use Save Draft there to update them.', 'info');
    return null;
  }), [addFlash, registerSaveHandler]);

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const holders = useMemo(
    () => shareholderAllocationSummary(bundle.shareholders, bundle.allocations, figures.price),
    [bundle.allocations, bundle.shareholders, figures.price]
  );

  const history = useMemo(() => {
    const submitted = submissions.filter((item) => inRange(item.issueDate || item.submittedAt, from, to));
    const drafts = applications
      .filter((item) => item.status !== 'Submitted')
      .filter((item) => inRange(item.issueDate || item.updatedAtIso || item.createdAtIso, from, to))
      .map((item) => ({ ...item, historyType: 'Draft' }));
    return [
      ...submitted.map((item) => ({ ...item, historyType: 'Submission' })),
      ...drafts,
    ];
  }, [applications, from, submissions, to]);

  const reference = bundle.application?.referenceNumber || 'draft';

  const exportExcel = () => {
    exportReportWorkbook({
      fileName: `Form06-Report-${reference}.xlsx`,
      application: bundle.application,
      capital: figures,
      holders,
      allocations: bundle.allocations,
      submissions: history,
    });
    addFlash('Excel report downloaded.', 'success');
  };

  const exportPdf = () => {
    const doc = generateReportPdf({
      application: bundle.application,
      capital: figures,
      holders,
      submissions: history,
    });
    downloadPdf(doc, `Form06-Report-${reference}.pdf`);
    addFlash('PDF report downloaded.', 'success');
  };

  return (
    <div className="grid">
      <div className="glass reveal no-print">
        <div className="row" style={{ marginBottom: '1rem' }}>
          <span className="card-icon" style={{ marginBottom: 0 }}><BarChart3 size={20} /></span>
          <div>
            <h3 style={{ margin: 0 }}>Reports & History</h3>
            <small>Current notice totals, shareholder and capital reports, and earlier submissions.</small>
          </div>
        </div>
        <div className="grid g2">
          <Field id="reportFrom" label="From date">
            <input id="reportFrom" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
          <Field id="reportTo" label="To date">
            <input id="reportTo" type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
        </div>
        <div className="actions" style={{ marginTop: '.4rem' }}>
          <button type="button" className="btn btn-gold" onClick={exportPdf}><Download size={16} /> Export PDF</button>
          <button type="button" className="btn btn-green" onClick={exportExcel}><FileSpreadsheet size={16} /> Export Excel</button>
          <button type="button" className="btn" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </div>
      </div>

      <div className="grid g4">
        <div className="glass stat">{formatNumber(figures.issuedShares)}<small>Total shares issued</small></div>
        <div className="glass stat">{formatNumber(figures.totalAllocated)}<small>Shares allocated</small></div>
        <div className="glass stat">{formatLKR(figures.totalNewCapital)}<small>Total new capital</small></div>
        <div className="glass stat">{formatLKR(figures.updatedStatedCapital)}<small>Updated stated capital</small></div>
      </div>

      <div className="glass">
        <h3>Shareholder report</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>NIC / Passport</th><th>Shares</th><th>Consideration</th><th>Contact</th></tr>
            </thead>
            <tbody>
              {holders.length === 0 ? <tr><td colSpan={5}>No shareholders on the open notice.</td></tr> : holders.map((row) => (
                <tr key={row.id}>
                  <td>{row.fullName}</td>
                  <td>{row.nicOrPassport}</td>
                  <td>{formatNumber(row.shares)}</td>
                  <td>{formatLKR(row.consideration)}</td>
                  <td>{[row.phone, row.email].filter(Boolean).join(' · ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass">
        <h3>Share capital report</h3>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr><th>Company</th><td>{bundle.company?.companyName || '—'}</td></tr>
              <tr><th>Registration number</th><td>{bundle.company?.registrationNumber || '—'}</td></tr>
              <tr><th>Issue date</th><td>{formatDate(bundle.shareIssue?.shareIssueDate)}</td></tr>
              <tr><th>Previous stated capital</th><td>{formatLKR(figures.previousStatedCapital)}</td></tr>
              <tr><th>Newly issued share value</th><td>{formatLKR(figures.newlyIssuedShareValue)}</td></tr>
              <tr><th>Total new capital</th><td>{formatLKR(figures.totalNewCapital)}</td></tr>
              <tr><th>Updated stated capital</th><td>{formatLKR(figures.updatedStatedCapital)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass">
        <h3>Previous submission history</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Reference</th>
                <th>Company</th>
                <th>Shares</th>
                <th>Stated capital</th>
                <th>Record</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr><td colSpan={7}>No notices in this date range.</td></tr>
              ) : history.map((item) => (
                <tr key={`${item.historyType}-${item.id}`}>
                  <td>{formatDate(item.issueDate || item.submittedAt || item.updatedAtIso)}</td>
                  <td>{item.referenceNumber || '—'}</td>
                  <td>{item.companyName || '—'}</td>
                  <td>{formatNumber(item.totalSharesIssued)}</td>
                  <td>{formatLKR(item.updatedStatedCapital)}</td>
                  <td>
                    <span className={`badge ${item.historyType === 'Submission' ? 'ok' : 'muted'}`}>{item.historyType}</span>
                    <small style={{ display: 'block' }}>{formatDateTime(item.submittedAt || item.updatedAtIso)}</small>
                  </td>
                  <td>
                    {item.applicationId || item.id ? (
                      <button
                        type="button"
                        className="btn btn-sm no-print"
                        disabled={saving}
                        onClick={() => loadNotice(item.applicationId || item.id)}
                      >
                        Open
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ModuleFooter showSave={false} showContinue={false} saving={saving} onPrev={() => goToStep(6)} />
      </div>
    </div>
  );
}
