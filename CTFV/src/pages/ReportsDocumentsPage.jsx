import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { deleteStoredDocument } from '../firebase/storageService';
import { calculateVatSummary } from '../utils/vatEngine';
import {
  formatLKR,
  formatDate,
  formatFileSize,
  currentMonthISO,
} from '../utils/formatters';
import { exportToCSV, exportToExcel, exportToPDF } from '../utils/exportUtils';
import FileUploader from '../components/FileUploader';

const REPORT_TYPES = [
  { id: 'monthly-vat', label: 'Monthly VAT Reports' },
  { id: 'quarterly-vat', label: 'Quarterly VAT Reports' },
  { id: 'annual-vat', label: 'Annual VAT Reports' },
  { id: 'sales', label: 'Sales Reports' },
  { id: 'purchases', label: 'Purchase Reports' },
  { id: 'vat-calculations', label: 'VAT Calculation Reports' },
  { id: 'vat-payments', label: 'VAT Payment Reports' },
  { id: 'companies', label: 'Company Reports' },
];

const DOC_CATEGORIES = [
  { value: 'vat-certificate', label: 'VAT Certificate' },
  { value: 'sales-invoice', label: 'Sales Invoice' },
  { value: 'purchase-invoice', label: 'Purchase Invoice' },
  { value: 'vat-return', label: 'VAT Return Filing' },
  { value: 'supporting-document', label: 'Supporting Document' },
];

export default function ReportsDocumentsPage() {
  const {
    companies,
    vatRegistrations,
    sales,
    purchases,
    vatCalculations,
    vatPayments,
    documents,
    notify,
    confirmAction,
    setPreviewDoc,
  } = useApp();

  const [tab, setTab] = useState('reports');

  // Reports filters
  const [reportType, setReportType] = useState('monthly-vat');
  const [companyId, setCompanyId] = useState('ALL');
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [filterMonth, setFilterMonth] = useState(currentMonthISO());

  // Documents filters & upload
  const [docSearch, setDocSearch] = useState('');
  const [docCategoryFilter, setDocCategoryFilter] = useState('ALL');
  const [uploadCompanyId, setUploadCompanyId] = useState('');
  const [uploadCategory, setUploadCategory] = useState('supporting-document');
  const [uploadTitle, setUploadTitle] = useState('');

  const companyNameForFilter = useMemo(() => {
    if (companyId === 'ALL') return 'All Companies';
    return companies.find((c) => c.id === companyId)?.companyName || 'Selected Company';
  }, [companyId, companies]);

  const reportDataset = useMemo(() => {
    const matchCompany = (rec) => companyId === 'ALL' || rec.companyId === companyId;

    if (reportType === 'monthly-vat') {
      const summary = calculateVatSummary({
        sales,
        purchases,
        companyId,
        periodType: 'monthly',
        periodKey: filterMonth,
      });
      return {
        title: `Monthly VAT Report (${filterMonth})`,
        headers: ['Metric', 'Count / Scope', 'Amount (LKR)'],
        rows: [
          ['Standard-Rated Taxable Sales', `${summary.salesCount} invoices`, formatLKR(summary.standardRatedSales)],
          ['Zero-Rated / Exempt Sales', '0% / Exempt', formatLKR(summary.zeroOrExemptSales)],
          ['Total Output VAT', 'Sales VAT Collected', formatLKR(summary.outputVat)],
          ['Total Taxable Purchases', `${summary.purchasesCount} invoices`, formatLKR(summary.totalPurchasesTaxable)],
          ['Eligible Input VAT Credit', 'Claimable', formatLKR(summary.eligibleInputVat)],
          ['Ineligible Input VAT', 'Disallowed', formatLKR(summary.ineligibleInputVat)],
          ['Net VAT Payable', 'Output − Eligible Input', formatLKR(summary.vatPayable)],
          ['Excess Input Credit C/F', 'If Input > Output', formatLKR(summary.excessInputCredit)],
        ],
        summaryLines: [
          `Company Scope: ${companyNameForFilter}`,
          `Period: ${filterMonth} | Net VAT Payable: ${formatLKR(summary.vatPayable)}`,
        ],
      };
    }

    if (reportType === 'quarterly-vat') {
      const rows = [1, 2, 3, 4].map((q) => {
        const key = `${filterYear}-Q${q}`;
        const s = calculateVatSummary({
          sales,
          purchases,
          companyId,
          periodType: 'quarterly',
          periodKey: key,
        });
        return [
          key,
          formatLKR(s.totalSalesTaxable),
          formatLKR(s.outputVat),
          formatLKR(s.totalPurchasesTaxable),
          formatLKR(s.eligibleInputVat),
          formatLKR(s.vatPayable),
          formatLKR(s.excessInputCredit),
        ];
      });
      return {
        title: `Quarterly VAT Report (${filterYear})`,
        headers: [
          'Quarter',
          'Taxable Sales',
          'Output VAT',
          'Taxable Purchases',
          'Eligible Input VAT',
          'VAT Payable',
          'Excess Credit',
        ],
        rows,
        summaryLines: [`Company Scope: ${companyNameForFilter}`, `Fiscal Year: ${filterYear}`],
      };
    }

    if (reportType === 'annual-vat') {
      const rows = Array.from({ length: 12 }, (_, idx) => {
        const mKey = `${filterYear}-${String(idx + 1).padStart(2, '0')}`;
        const s = calculateVatSummary({
          sales,
          purchases,
          companyId,
          periodType: 'monthly',
          periodKey: mKey,
        });
        return [
          mKey,
          s.salesCount,
          formatLKR(s.totalSalesTaxable),
          formatLKR(s.outputVat),
          s.purchasesCount,
          formatLKR(s.eligibleInputVat),
          formatLKR(s.vatPayable),
        ];
      });
      return {
        title: `Annual VAT Report (${filterYear})`,
        headers: [
          'Month',
          'Sales Inv',
          'Taxable Sales',
          'Output VAT',
          'Purchase Inv',
          'Eligible Input VAT',
          'VAT Payable',
        ],
        rows,
        summaryLines: [`Company Scope: ${companyNameForFilter}`, `Annual Summary: ${filterYear}`],
      };
    }

    if (reportType === 'sales') {
      const list = sales.filter((s) => matchCompany(s));
      return {
        title: 'Sales Report',
        headers: ['Invoice #', 'Date', 'Company', 'Customer', 'Taxable (LKR)', 'VAT %', 'VAT (LKR)', 'Total (LKR)'],
        rows: list.map((s) => [
          s.invoiceNumber,
          formatDate(s.invoiceDate),
          s.companyName || '—',
          s.customerName,
          formatLKR(s.taxableAmount),
          `${s.vatRate}%`,
          formatLKR(s.vatAmount),
          formatLKR(s.totalAmount),
        ]),
        summaryLines: [`Total Invoices: ${list.length}`],
      };
    }

    if (reportType === 'purchases') {
      const list = purchases.filter((p) => matchCompany(p));
      return {
        title: 'Purchase Report',
        headers: ['Invoice #', 'Date', 'Company', 'Supplier', 'Taxable (LKR)', 'VAT %', 'Eligible', 'Input VAT (LKR)', 'Total (LKR)'],
        rows: list.map((p) => [
          p.invoiceNumber,
          formatDate(p.invoiceDate),
          p.companyName || '—',
          p.supplierName,
          formatLKR(p.taxableAmount),
          `${p.vatRate}%`,
          p.inputVatEligible !== false ? 'Yes' : 'No',
          formatLKR(p.vatAmount),
          formatLKR(p.totalAmount),
        ]),
        summaryLines: [`Total Purchase Invoices: ${list.length}`],
      };
    }

    if (reportType === 'vat-calculations') {
      const list = vatCalculations.filter((c) => matchCompany(c));
      return {
        title: 'VAT Calculation Report',
        headers: ['Period', 'Company', 'Type', 'Taxable Sales', 'Output VAT', 'Eligible Input VAT', 'VAT Payable', 'Excess Credit'],
        rows: list.map((c) => [
          c.period,
          c.companyName,
          c.periodType,
          formatLKR(c.totalSalesTaxable),
          formatLKR(c.outputVat),
          formatLKR(c.eligibleInputVat),
          formatLKR(c.vatPayable),
          formatLKR(c.excessInputCredit),
        ]),
        summaryLines: [`Saved Calculations: ${list.length}`],
      };
    }

    if (reportType === 'vat-payments') {
      const list = vatPayments.filter((p) => matchCompany(p));
      return {
        title: 'VAT Payment Report',
        headers: ['Reference #', 'Company', 'Period', 'Payment Date', 'Method', 'Amount Paid (LKR)', 'Status'],
        rows: list.map((p) => [
          p.referenceNumber,
          p.companyName,
          p.vatPeriod || '—',
          formatDate(p.paymentDate),
          p.paymentMethod,
          formatLKR(p.amountPaid),
          p.status,
        ]),
        summaryLines: [`Total Payments: ${list.length}`],
      };
    }

    // companies report
    return {
      title: 'Company Registry & VAT Status Report',
      headers: ['Reg Number', 'Company Name', 'Type', 'Email', 'Contact', 'Status', 'VAT Reg #'],
      rows: companies.map((c) => {
        const reg = vatRegistrations.find((v) => v.companyId === c.id);
        return [
          c.registrationNumber,
          c.companyName,
          c.companyType,
          c.email,
          c.contactNumber,
          c.status,
          reg ? `${reg.vatNumber} (${reg.status})` : 'Not Registered',
        ];
      }),
      summaryLines: [`Total Companies: ${companies.length}`],
    };
  }, [
    reportType,
    companyId,
    companyNameForFilter,
    filterYear,
    filterMonth,
    sales,
    purchases,
    vatCalculations,
    vatPayments,
    companies,
    vatRegistrations,
  ]);

  const filteredDocs = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    return documents.filter((d) => {
      if (docCategoryFilter !== 'ALL' && d.category !== docCategoryFilter) return false;
      if (!q) return true;
      return [d.title, d.fileName, d.companyName, d.category]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [documents, docSearch, docCategoryFilter]);

  const handleDeleteDocument = (docItem) => {
    confirmAction({
      title: 'Delete Stored Document',
      message: `Permanently delete "${docItem.title || docItem.fileName}" from Firebase Storage and Firestore?`,
      onConfirm: async () => {
        await deleteStoredDocument(docItem);
        notify('Document deleted from Storage and Firestore.', 'success');
      },
    });
  };

  return (
    <div className="reveal">
      <div className="row between" style={{ marginBottom: '1.1rem' }}>
        <div>
          <span className="eyebrow">Module 08</span>
          <h1>Reports &amp; Document Management</h1>
          <p style={{ marginBottom: 0 }}>
            Generate &amp; export PDF, Excel (.xlsx), and CSV compliance reports, and manage
            uploaded Firebase Storage documents.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${tab === 'reports' ? 'active' : ''}`}
          onClick={() => setTab('reports')}
        >
          Financial &amp; VAT Reports
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'documents' ? 'active' : ''}`}
          onClick={() => setTab('documents')}
        >
          Document Management ({documents.length})
        </button>
      </div>

      {tab === 'reports' && (
        <>
          <div className="glass" style={{ marginBottom: '1.1rem' }}>
            <div className="filter-bar">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Report Type</label>
                <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                  {REPORT_TYPES.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>Company Filter</label>
                <select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                  <option value="ALL">All Companies</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              {reportType === 'monthly-vat' && (
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Month</label>
                  <input
                    type="month"
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                  />
                </div>
              )}
              {(reportType === 'quarterly-vat' || reportType === 'annual-vat') && (
                <div className="field" style={{ marginBottom: 0 }}>
                  <label>Year</label>
                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                  />
                </div>
              )}
              <div className="row">
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => {
                    exportToPDF({
                      filename: `CTFV-${reportType}.pdf`,
                      title: reportDataset.title,
                      subtitle: companyNameForFilter,
                      headers: reportDataset.headers,
                      rows: reportDataset.rows,
                      summaryLines: reportDataset.summaryLines,
                    });
                    notify('PDF report exported.', 'success');
                  }}
                >
                  ⬇ Export PDF
                </button>
                <button
                  type="button"
                  className="btn btn-green btn-sm"
                  onClick={() => {
                    exportToExcel({
                      filename: `CTFV-${reportType}.xlsx`,
                      sheetName: reportType,
                      headers: reportDataset.headers,
                      rows: reportDataset.rows,
                    });
                    notify('Excel (.xlsx) report exported.', 'success');
                  }}
                >
                  ⬇ Export Excel
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    exportToCSV({
                      filename: `CTFV-${reportType}.csv`,
                      headers: reportDataset.headers,
                      rows: reportDataset.rows,
                    });
                    notify('CSV report exported.', 'success');
                  }}
                >
                  ⬇ Export CSV
                </button>
              </div>
            </div>
          </div>

          <div className="glass">
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <div>
                <h3 style={{ margin: 0 }}>{reportDataset.title}</h3>
                <small className="muted">{reportDataset.summaryLines.join(' • ')}</small>
              </div>
              <span className="badge cyan">{reportDataset.rows.length} rows</span>
            </div>

            {reportDataset.rows.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {reportDataset.headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reportDataset.rows.map((row, idx) => (
                      <tr key={idx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">No records available for the selected report filters.</div>
            )}
          </div>
        </>
      )}

      {tab === 'documents' && (
        <div className="grid g2">
          <div className="glass">
            <h3>Upload Supporting Document</h3>
            <p className="muted">
              Files are uploaded directly to Firebase Storage and indexed in Firestore.
            </p>
            <div className="field">
              <label>Associated Company</label>
              <select
                value={uploadCompanyId}
                onChange={(e) => setUploadCompanyId(e.target.value)}
              >
                <option value="">General / All Companies</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Document Category</label>
              <select
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
              >
                {DOC_CATEGORIES.map((dc) => (
                  <option key={dc.value} value={dc.value}>
                    {dc.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Document Title / Reference (Optional)</label>
              <input
                type="text"
                placeholder="e.g., Q4 IRD VAT Assessment Letter"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />
            </div>

            <FileUploader
              label="Select File (PDF, Image, CSV, Excel up to 15 MB)"
              category={uploadCategory}
              companyId={uploadCompanyId || 'general'}
              companyName={companies.find((c) => c.id === uploadCompanyId)?.companyName || 'General'}
              relatedType="document-center"
              titlePrefix={uploadTitle.trim()}
              onUploaded={() => setUploadTitle('')}
            />
          </div>

          <div className="glass">
            <div className="row between" style={{ marginBottom: '.8rem' }}>
              <h3 style={{ margin: 0 }}>Document Repository ({filteredDocs.length})</h3>
            </div>
            <div className="filter-bar" style={{ marginBottom: '.9rem' }}>
              <div className="field" style={{ marginBottom: 0 }}>
                <input
                  type="text"
                  placeholder="Search files..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <select
                  value={docCategoryFilter}
                  onChange={(e) => setDocCategoryFilter(e.target.value)}
                >
                  <option value="ALL">All Categories</option>
                  {DOC_CATEGORIES.map((dc) => (
                    <option key={dc.value} value={dc.value}>
                      {dc.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredDocs.length > 0 ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Category</th>
                      <th>Size</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocs.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <strong>{d.title || d.fileName}</strong>
                          <div>
                            <small className="muted">
                              {d.companyName || 'General'} • {formatDate(d.uploadedDate || d.createdAt)}
                            </small>
                          </div>
                        </td>
                        <td>
                          <span className="badge cyan">{d.category}</span>
                        </td>
                        <td>{formatFileSize(d.fileSize)}</td>
                        <td>
                          <div className="row" style={{ gap: '.35rem' }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              onClick={() => setPreviewDoc(d)}
                            >
                              Preview
                            </button>
                            <a
                              href={d.downloadUrl}
                              download={d.fileName}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-sm btn-green"
                            >
                              Download
                            </a>
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => handleDeleteDocument(d)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">No uploaded documents found.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
