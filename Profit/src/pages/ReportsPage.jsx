import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
} from 'lucide-react';
import DataTable from '../components/common/DataTable';
import FormField from '../components/common/FormField';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_STATUSES,
} from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { isFirebaseConfigured } from '../firebase/config';
import { COLLECTIONS, getAllRecords } from '../services/firestoreService';
import { showError, showSuccess } from '../utils/alerts';
import { exportReportExcel, exportReportPDF } from '../utils/exportUtils';
import { formatCurrency, formatDate, roundMoney } from '../utils/formatters';
import { calculatePnL, isWithinDateRange } from '../utils/pnlCalculator';
import { validateOptionalDate, validateSelection } from '../utils/validators';

const REPORT_TYPES = [
  'Income Report',
  'Expense Report',
  'Sales Report',
  'Purchase Report',
  'Profit & Loss Statement',
];

export default function ReportsPage() {
  const { settings, globalSearch, pushNotification } = useSettings();

  const [reportType, setReportType] = useState('Income Report');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [category, setCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const submitLock = useRef(false);

  const [datasets, setDatasets] = useState({
    incomes: [],
    expenses: [],
    sales: [],
    purchases: [],
  });

  const [generatedConfig, setGeneratedConfig] = useState({
    reportType: 'Income Report',
    startDate: '',
    endDate: '',
    category: '',
  });

  const categoryOptions = useMemo(() => {
    switch (reportType) {
      case 'Income Report':
        return INCOME_CATEGORIES;
      case 'Expense Report':
        return EXPENSE_CATEGORIES;
      case 'Sales Report':
        return PAYMENT_STATUSES;
      case 'Purchase Report':
        return ['Paid', 'Pending', 'Partial', 'Cancelled'];
      default:
        return [];
    }
  }, [reportType]);

  const fetchDatasets = useCallback(async (notify = false) => {
    if (!isFirebaseConfigured) {
      setDatasets({ incomes: [], expenses: [], sales: [], purchases: [] });
      return true;
    }
    setLoading(true);
    try {
      const [incomes, expenses, sales, purchases] = await Promise.all([
        getAllRecords(COLLECTIONS.INCOMES),
        getAllRecords(COLLECTIONS.EXPENSES),
        getAllRecords(COLLECTIONS.SALES),
        getAllRecords(COLLECTIONS.PURCHASES),
      ]);
      setDatasets({ incomes, expenses, sales, purchases });
      if (notify) {
        showSuccess('Report Generated', 'Report compiled from live Cloud Firestore records.');
      }
      return true;
    } catch (err) {
      showError('Report Generation Failed', err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDatasets(false);
  }, [fetchDatasets]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (submitLock.current) return;
    const nextErrors = {};
    const reportTypeError = validateSelection(reportType, REPORT_TYPES, 'Report Type');
    const startError = validateOptionalDate(startDate, 'Start Date');
    const endError = validateOptionalDate(endDate, 'End Date');
    if (reportTypeError) nextErrors.reportType = reportTypeError;
    if (startError) nextErrors.startDate = startError;
    if (endError) nextErrors.endDate = endError;
    if (startDate && endDate && startDate > endDate) {
      nextErrors.endDate = 'End Date cannot be earlier than Start Date.';
    }
    if (category) {
      const categoryError = validateSelection(category, categoryOptions, 'Category');
      if (categoryError) nextErrors.category = categoryError;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    submitLock.current = true;
    try {
      const loaded = await fetchDatasets(true);
      if (loaded) {
        setGeneratedConfig({ reportType, startDate, endDate, category });
        pushNotification('Financial Report Generated', `${reportType} ready for review/export.`);
      }
    } finally {
      submitLock.current = false;
    }
  };

  const reportPayload = useMemo(() => {
    const { reportType: type, startDate: sDate, endDate: eDate, category: cat } = generatedConfig;
    const currency = settings.currency || 'USD';
    const search = (searchTerm || globalSearch).trim().toLowerCase();

    if (type === 'Income Report') {
      const rows = datasets.incomes
        .filter((r) => isWithinDateRange(r.incomeDate, sDate, eDate))
        .filter((r) => (!cat ? true : r.category === cat))
        .filter((r) =>
          !search
            ? true
            : [r.incomeId, r.title, r.category, r.paymentMethod, r.referenceNumber]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(search)
        );
      const total = roundMoney(rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0));
      return {
        title: 'Income Financial Report',
        columns: [
          { key: 'incomeId', label: 'Income ID', cellClassName: 'cell-id' },
          { key: 'title', label: 'Title', cellClassName: 'cell-strong' },
          { key: 'category', label: 'Category' },
          { key: 'paymentMethod', label: 'Payment Method' },
          { key: 'incomeDate', label: 'Date', render: (r) => formatDate(r.incomeDate) },
          {
            key: 'amount',
            label: 'Amount',
            cellClassName: 'cell-amount positive',
            render: (r) => formatCurrency(r.amount, currency),
          },
        ],
        rows,
        exportHeaders: ['Income ID', 'Title', 'Category', 'Payment Method', 'Date', 'Reference #', `Amount (${currency})`],
        exportRows: rows.map((r) => [
          r.incomeId || '',
          r.title || '',
          r.category || '',
          r.paymentMethod || '',
          r.incomeDate || '',
          r.referenceNumber || '',
          Number(r.amount) || 0,
        ]),
        summaryLabel: 'Total Filtered Income',
        summaryValue: formatCurrency(total, currency),
      };
    }

    if (type === 'Expense Report') {
      const rows = datasets.expenses
        .filter((r) => isWithinDateRange(r.expenseDate, sDate, eDate))
        .filter((r) => (!cat ? true : r.category === cat))
        .filter((r) =>
          !search
            ? true
            : [r.expenseId, r.title, r.category, r.paymentMethod, r.referenceNumber]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(search)
        );
      const total = roundMoney(rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0));
      return {
        title: 'Expense Financial Report',
        columns: [
          { key: 'expenseId', label: 'Expense ID', cellClassName: 'cell-id' },
          { key: 'title', label: 'Title', cellClassName: 'cell-strong' },
          { key: 'category', label: 'Category' },
          { key: 'paymentMethod', label: 'Payment Method' },
          { key: 'expenseDate', label: 'Date', render: (r) => formatDate(r.expenseDate) },
          {
            key: 'amount',
            label: 'Amount',
            cellClassName: 'cell-amount negative',
            render: (r) => formatCurrency(r.amount, currency),
          },
        ],
        rows,
        exportHeaders: ['Expense ID', 'Title', 'Category', 'Payment Method', 'Date', 'Reference #', `Amount (${currency})`],
        exportRows: rows.map((r) => [
          r.expenseId || '',
          r.title || '',
          r.category || '',
          r.paymentMethod || '',
          r.expenseDate || '',
          r.referenceNumber || '',
          Number(r.amount) || 0,
        ]),
        summaryLabel: 'Total Filtered Expenses',
        summaryValue: formatCurrency(total, currency),
      };
    }

    if (type === 'Sales Report') {
      const rows = datasets.sales
        .filter((r) => isWithinDateRange(r.salesDate, sDate, eDate))
        .filter((r) => (!cat ? true : r.paymentStatus === cat))
        .filter((r) =>
          !search
            ? true
            : [r.salesId, r.customerName, r.invoiceNumber, r.productName, r.paymentStatus]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(search)
        );
      const total = roundMoney(
        rows
          .filter((r) => r.paymentStatus !== 'Cancelled')
          .reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0)
      );
      return {
        title: 'Sales Financial Report',
        columns: [
          { key: 'salesId', label: 'Sales ID', cellClassName: 'cell-id' },
          { key: 'invoiceNumber', label: 'Invoice #', cellClassName: 'mono' },
          { key: 'customerName', label: 'Customer', cellClassName: 'cell-strong' },
          { key: 'productName', label: 'Product / Service' },
          { key: 'paymentStatus', label: 'Status' },
          { key: 'salesDate', label: 'Date', render: (r) => formatDate(r.salesDate) },
          {
            key: 'totalAmount',
            label: 'Total Amount',
            cellClassName: 'cell-amount positive',
            render: (r) => formatCurrency(r.totalAmount, currency),
          },
        ],
        rows,
        exportHeaders: [
          'Sales ID',
          'Invoice #',
          'Customer',
          'Product / Service',
          'Qty',
          'Status',
          'Date',
          `Total (${currency})`,
        ],
        exportRows: rows.map((r) => [
          r.salesId || '',
          r.invoiceNumber || '',
          r.customerName || '',
          r.productName || '',
          Number(r.quantity) || 0,
          r.paymentStatus || '',
          r.salesDate || '',
          Number(r.totalAmount) || 0,
        ]),
        summaryLabel: 'Active Sales Total',
        summaryValue: formatCurrency(total, currency),
      };
    }

    if (type === 'Purchase Report') {
      const rows = datasets.purchases
        .filter((r) => isWithinDateRange(r.purchaseDate, sDate, eDate))
        .filter((r) => (!cat ? true : r.paymentStatus === cat))
        .filter((r) =>
          !search
            ? true
            : [r.purchaseId, r.supplierName, r.purchaseReferenceNumber, r.productName, r.paymentStatus]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(search)
        );
      const total = roundMoney(
        rows
          .filter((r) => r.paymentStatus !== 'Cancelled')
          .reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0)
      );
      return {
        title: 'Purchase Financial Report',
        columns: [
          { key: 'purchaseId', label: 'Purchase ID', cellClassName: 'cell-id' },
          { key: 'purchaseReferenceNumber', label: 'Ref #', cellClassName: 'mono' },
          { key: 'supplierName', label: 'Supplier', cellClassName: 'cell-strong' },
          { key: 'productName', label: 'Product' },
          { key: 'paymentStatus', label: 'Status' },
          { key: 'purchaseDate', label: 'Date', render: (r) => formatDate(r.purchaseDate) },
          {
            key: 'totalAmount',
            label: 'Total Amount',
            cellClassName: 'cell-amount negative',
            render: (r) => formatCurrency(r.totalAmount, currency),
          },
        ],
        rows,
        exportHeaders: [
          'Purchase ID',
          'Reference #',
          'Supplier',
          'Product',
          'Qty',
          'Status',
          'Date',
          `Total (${currency})`,
        ],
        exportRows: rows.map((r) => [
          r.purchaseId || '',
          r.purchaseReferenceNumber || '',
          r.supplierName || '',
          r.productName || '',
          Number(r.quantity) || 0,
          r.paymentStatus || '',
          r.purchaseDate || '',
          Number(r.totalAmount) || 0,
        ]),
        summaryLabel: 'Active Purchases Total',
        summaryValue: formatCurrency(total, currency),
      };
    }

    // Profit & Loss Statement tabular report
    const pnl = calculatePnL({
      ...datasets,
      startDate: sDate,
      endDate: eDate,
    });
    const statementRows = [
      { docId: 'pnl-sales', metric: 'Total Sales Revenue', source: `${pnl.counts.sales} active sales`, amount: pnl.totalSales },
      { docId: 'pnl-income', metric: 'Total Other Income', source: `${pnl.counts.incomes} income records`, amount: pnl.totalIncome },
      { docId: 'pnl-rev', metric: 'Total Revenue', source: 'Sales + Income', amount: pnl.totalRevenue },
      { docId: 'pnl-cogs', metric: 'Cost of Goods Sold (COGS)', source: `${pnl.counts.purchases} active purchases`, amount: pnl.costOfGoodsSold },
      { docId: 'pnl-gp', metric: 'Gross Profit', source: `Margin ${pnl.grossMarginPct}%`, amount: pnl.grossProfit },
      { docId: 'pnl-exp', metric: 'Total Operating Expenses', source: `${pnl.counts.expenses} expense records`, amount: pnl.totalExpenses },
      { docId: 'pnl-np', metric: 'Net Profit', source: 'Surplus', amount: pnl.netProfit },
      { docId: 'pnl-nl', metric: 'Net Loss', source: 'Deficit', amount: pnl.netLoss },
    ];
    return {
      title: 'Profit & Loss Statement Report',
      columns: [
        { key: 'metric', label: 'Financial Line Item', cellClassName: 'cell-strong' },
        { key: 'source', label: 'Basis / Records' },
        {
          key: 'amount',
          label: `Amount (${currency})`,
          cellClassName: 'cell-amount',
          render: (r) => formatCurrency(r.amount, currency),
        },
      ],
      rows: statementRows,
      exportHeaders: ['Financial Line Item', 'Basis / Records', `Amount (${currency})`],
      exportRows: statementRows.map((r) => [r.metric, r.source, r.amount]),
      summaryLabel: pnl.netLoss > 0 ? 'Net Loss' : 'Net Profit',
      summaryValue: formatCurrency(pnl.netLoss > 0 ? -pnl.netLoss : pnl.netProfit, currency),
    };
  }, [generatedConfig, datasets, settings.currency, searchTerm, globalSearch]);

  const subtitle =
    generatedConfig.startDate || generatedConfig.endDate
      ? `Period: ${generatedConfig.startDate || 'Beginning'} to ${generatedConfig.endDate || 'Present'}`
      : 'Period: All Available Dates';

  const handleDownloadPDF = () => {
    exportReportPDF(
      {
        title: reportPayload.title,
        subtitle,
        columns: reportPayload.exportHeaders,
        rows: reportPayload.exportRows.map((row) =>
          row.map((cell, idx) =>
            idx === row.length - 1 && typeof cell === 'number'
              ? formatCurrency(cell, settings.currency)
              : String(cell)
          )
        ),
      },
      settings
    );
  };

  const handleDownloadExcel = () => {
    exportReportExcel({
      sheetName: generatedConfig.reportType,
      columns: reportPayload.exportHeaders,
      rows: reportPayload.exportRows,
      fileName: generatedConfig.reportType.replace(/[^a-zA-Z0-9]+/g, '_'),
    });
  };

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <section className="glass-card no-print">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="card-title">Financial Reports Generator</h2>
              <p className="card-subtitle">
                Filter live Cloud Firestore records and export executive PDF, Excel (.xlsx), or print-ready statements.
              </p>
            </div>
          </div>
        </div>

        <form className="card-body" onSubmit={handleGenerate}>
          <div className="form-grid-4">
            <FormField
              label="Report Type"
              name="reportType"
              type="select"
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value);
                setCategory('');
                setErrors((prev) => ({ ...prev, reportType: '', category: '' }));
              }}
              options={REPORT_TYPES}
              required
              error={errors.reportType}
            />

            <FormField
              label="Start Date"
              name="startDate"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setErrors((prev) => ({ ...prev, startDate: '', endDate: '' }));
              }}
              error={errors.startDate}
            />

            <FormField
              label="End Date"
              name="endDate"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setErrors((prev) => ({ ...prev, endDate: '' }));
              }}
              error={errors.endDate}
            />

            <FormField
              label={
                reportType === 'Sales Report' || reportType === 'Purchase Report'
                  ? 'Category / Status'
                  : 'Category'
              }
              name="category"
              type="select"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setErrors((prev) => ({ ...prev, category: '' }));
              }}
              options={categoryOptions}
              disabled={reportType === 'Profit & Loss Statement'}
              placeholder="All Categories"
              error={errors.category}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <FileText size={17} />
              {loading ? 'Generating...' : 'Generate Report'}
            </button>

            <button
              type="button"
              className="btn btn-cyan"
              onClick={handleDownloadPDF}
              disabled={reportPayload.rows.length === 0}
            >
              <Download size={16} />
              Download PDF
            </button>

            <button
              type="button"
              className="btn btn-emerald"
              onClick={handleDownloadExcel}
              disabled={reportPayload.rows.length === 0}
            >
              <FileSpreadsheet size={16} />
              Download Excel
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Print Report
            </button>
          </div>
        </form>
      </section>

      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h3 className="card-title">{reportPayload.title}</h3>
              <p className="card-subtitle">
                {subtitle}
                {generatedConfig.category ? ` • Filter: ${generatedConfig.category}` : ''}
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              {reportPayload.summaryLabel}
            </div>
            <div className="mono" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--accent-gold-bright)' }}>
              {reportPayload.summaryValue}
            </div>
          </div>
        </div>

        <div className="card-body">
          <DataTable
            columns={reportPayload.columns}
            data={reportPayload.rows}
            loading={loading}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Filter generated report rows..."
            emptyTitle="No Matching Report Records"
            emptyDescription="Adjust the report type, date window, or category filter and click Generate Report."
          />
        </div>
      </section>
    </div>
  );
}
