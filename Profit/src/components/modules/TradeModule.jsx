import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileText,
  PlusCircle,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../../constants/options';
import { useSettings } from '../../context/SettingsContext';
import { isFirebaseConfigured } from '../../firebase/config';
import {
  createRecord,
  deleteRecord,
  getAllRecords,
  updateRecord,
} from '../../services/firestoreService';
import { deleteDocument, uploadDocument } from '../../services/storageService';
import { confirmDelete, showError, showSuccess } from '../../utils/alerts';
import { exportInvoicePDF } from '../../utils/exportUtils';
import { formatCurrency, formatDate, generateId, getTodayISO } from '../../utils/formatters';
import {
  calculateTradeTotals,
  isBlank,
  validateDate,
  validateName,
  validateNonNegativeNumber,
  validateOptionalEmail,
  validatePhone,
  validatePositiveNumber,
  validateSelection,
} from '../../utils/validators';
import DataTable from '../common/DataTable';
import FileUploadField from '../common/FileUploadField';
import FormField from '../common/FormField';
import RecordModal from '../common/RecordModal';

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Paid':
      return 'badge-emerald';
    case 'Pending':
      return 'badge-gold';
    case 'Partial':
      return 'badge-cyan';
    case 'Overdue':
    case 'Cancelled':
      return 'badge-rose';
    default:
      return 'badge-slate';
  }
}

export default function TradeModule({ mode }) {
  const isSales = mode === 'sales';
  const { settings, globalSearch, pushNotification } = useSettings();

  const collectionName = isSales ? 'sales' : 'purchases';
  const storageFolder = isSales ? 'sales-documents' : 'purchase-documents';
  const entitySingular = isSales ? 'Sale' : 'Purchase';
  const entityPlural = isSales ? 'Sales' : 'Purchases';
  const idFieldName = isSales ? 'salesId' : 'purchaseId';
  const idLabel = isSales ? 'Sales ID' : 'Purchase ID';
  const idPrefix = isSales ? settings.salesPrefix || 'SLS' : settings.purchasePrefix || 'PUR';
  const partyNameField = isSales ? 'customerName' : 'supplierName';
  const partyNameLabel = isSales ? 'Customer Name' : 'Supplier Name';
  const partyContactField = isSales ? 'customerContact' : 'supplierContact';
  const partyContactLabel = isSales ? 'Customer Contact' : 'Supplier Contact';
  const refField = isSales ? 'invoiceNumber' : 'purchaseReferenceNumber';
  const refLabel = isSales ? 'Invoice Number' : 'Purchase Reference Number';
  const productLabel = isSales ? 'Product / Service Name' : 'Product Name';
  const dateField = isSales ? 'salesDate' : 'purchaseDate';
  const dateLabel = isSales ? 'Sales Date' : 'Purchase Date';

  const buildInitialForm = useCallback(
    () => ({
      [idFieldName]: generateId(idPrefix),
      [partyNameField]: '',
      [partyContactField]: '',
      [refField]: isSales ? generateId(settings.invoicePrefix || 'INV') : '',
      productName: '',
      quantity: '1',
      unitPrice: '',
      discount: '0',
      tax: String(settings.defaultTaxRate ?? 10),
      [dateField]: getTodayISO(),
      paymentMethod: '',
      paymentStatus: 'Paid',
      description: '',
      attachmentUrl: '',
      attachmentName: '',
      attachmentPath: '',
    }),
    [
      idFieldName,
      idPrefix,
      partyNameField,
      partyContactField,
      refField,
      isSales,
      settings.invoicePrefix,
      settings.defaultTaxRate,
      dateField,
    ]
  );

  const [formData, setFormData] = useState(buildInitialForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [editingDocId, setEditingDocId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [viewRecord, setViewRecord] = useState(null);

  const totals = useMemo(
    () =>
      calculateTradeTotals({
        quantity: formData.quantity,
        unitPrice: formData.unitPrice,
        discount: isSales ? formData.discount : 0,
        taxRate: formData.tax,
      }),
    [formData.quantity, formData.unitPrice, formData.discount, formData.tax, isSales]
  );

  const loadRecords = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setRecords([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await getAllRecords(collectionName);
      setRecords(data);
    } catch (err) {
      showError(`Failed to Load ${entityPlural}`, err.message);
    } finally {
      setLoading(false);
    }
  }, [collectionName, entityPlural]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const resetForm = useCallback(() => {
    setFormData(buildInitialForm());
    setSelectedFile(null);
    setErrors({});
    setEditingDocId(null);
  }, [buildInitialForm]);

  const validateForm = () => {
    const nextErrors = {};
    const partyNameError = validateName(formData[partyNameField], partyNameLabel);
    if (partyNameError) nextErrors[partyNameField] = partyNameError;
    if (!isBlank(formData[partyContactField])) {
      const contactValue = formData[partyContactField].trim();
      const contactError = contactValue.includes('@')
        ? validateOptionalEmail(contactValue)
        : validatePhone(contactValue, { label: partyContactLabel });
      if (contactError) nextErrors[partyContactField] = contactError;
    }
    if (isBlank(formData.productName)) {
      nextErrors.productName = `${productLabel} is required.`;
    }
    const qtyError = validatePositiveNumber(formData.quantity, 'Quantity');
    if (qtyError) nextErrors.quantity = qtyError;

    const priceError = validatePositiveNumber(formData.unitPrice, 'Unit Price');
    if (priceError) nextErrors.unitPrice = priceError;

    if (isSales) {
      const discError = validateNonNegativeNumber(formData.discount, 'Discount');
      if (discError) {
        nextErrors.discount = discError;
      } else if (Number(formData.discount) > totals.subtotal) {
        nextErrors.discount = 'Discount cannot exceed line subtotal.';
      }
    }

    const taxError = validateNonNegativeNumber(formData.tax, 'Tax');
    if (taxError) nextErrors.tax = taxError;

    const dateError = validateDate(formData[dateField], dateLabel);
    if (dateError) nextErrors[dateField] = dateError;
    const paymentError = validateSelection(formData.paymentMethod, PAYMENT_METHODS, 'Payment Method');
    if (paymentError) nextErrors.paymentMethod = paymentError;
    const statusOptions = isSales ? PAYMENT_STATUSES : ['Paid', 'Pending', 'Partial', 'Cancelled'];
    const statusError = validateSelection(formData.paymentStatus, statusOptions, 'Payment Status');
    if (statusError) nextErrors.paymentStatus = statusError;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildPayload = async () => {
    let attachment = {
      attachmentUrl: formData.attachmentUrl || '',
      attachmentName: formData.attachmentName || '',
      attachmentPath: formData.attachmentPath || '',
    };

    if (selectedFile) attachment = await uploadDocument(storageFolder, selectedFile);

    const payload = {
      [idFieldName]: formData[idFieldName].trim(),
      [partyNameField]: formData[partyNameField].trim(),
      [partyContactField]: formData[partyContactField].trim(),
      [refField]: formData[refField].trim(),
      productName: formData.productName.trim(),
      quantity: Number(formData.quantity),
      unitPrice: Number(formData.unitPrice),
      tax: Number(formData.tax) || 0,
      taxAmount: totals.taxAmount,
      subtotal: totals.subtotal,
      totalAmount: totals.totalAmount,
      [dateField]: formData[dateField],
      paymentMethod: formData.paymentMethod,
      paymentStatus: formData.paymentStatus,
      description: formData.description.trim(),
      ...attachment,
    };

    if (isSales) {
      payload.discount = Number(formData.discount) || 0;
    }

    return payload;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (submitLock.current || editingDocId || !validateForm()) return;

    submitLock.current = true;
    setSubmitting(true);
    let payload;
    let recordPersisted = false;
    try {
      payload = await buildPayload();
      await createRecord(collectionName, payload);
      recordPersisted = true;
      await loadRecords();
      pushNotification(
        `${entitySingular} Recorded`,
        `${payload.productName} • ${formatCurrency(payload.totalAmount, settings.currency)}`
      );
      resetForm();
      await showSuccess(
        `${entitySingular} Saved`,
        `${entitySingular} ${payload[idFieldName]} has been saved to Cloud Firestore.`
      );
    } catch (err) {
      if (!recordPersisted && selectedFile && payload?.attachmentPath) {
        await deleteDocument(payload.attachmentPath);
      }
      showError(`Save ${entitySingular} Failed`, err.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (submitLock.current || !editingDocId || !validateForm()) return;

    submitLock.current = true;
    setSubmitting(true);
    let payload;
    let recordPersisted = false;
    try {
      payload = await buildPayload();
      await updateRecord(collectionName, editingDocId, payload);
      recordPersisted = true;
      if (selectedFile && formData.attachmentPath) {
        await deleteDocument(formData.attachmentPath);
      }
      await loadRecords();
      pushNotification(`${entitySingular} Updated`, `${payload[idFieldName]} updated.`);
      resetForm();
      await showSuccess(
        `${entitySingular} Updated`,
        `${entitySingular} ${payload[idFieldName]} has been updated.`
      );
    } catch (err) {
      if (
        !recordPersisted &&
        selectedFile &&
        payload?.attachmentPath &&
        payload.attachmentPath !== formData.attachmentPath
      ) {
        await deleteDocument(payload.attachmentPath);
      }
      showError(`Update ${entitySingular} Failed`, err.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const handleGenerateInvoice = () => {
    if (!validateForm()) return;
    exportInvoicePDF(
      {
        ...formData,
        subtotal: totals.subtotal,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
      },
      settings
    );
    pushNotification('Invoice Generated', `PDF created for ${formData.invoiceNumber || formData.salesId}`);
  };

  const handleEdit = (row) => {
    setEditingDocId(row.docId);
    setSelectedFile(null);
    setErrors({});
    setFormData({
      [idFieldName]: row[idFieldName] || '',
      [partyNameField]: row[partyNameField] || '',
      [partyContactField]: row[partyContactField] || '',
      [refField]: row[refField] || '',
      productName: row.productName || '',
      quantity: String(row.quantity ?? 1),
      unitPrice: String(row.unitPrice ?? ''),
      discount: String(row.discount ?? 0),
      tax: String(row.tax ?? 0),
      [dateField]: row[dateField] || getTodayISO(),
      paymentMethod: row.paymentMethod || '',
      paymentStatus: row.paymentStatus || 'Paid',
      description: row.description || '',
      attachmentUrl: row.attachmentUrl || '',
      attachmentName: row.attachmentName || '',
      attachmentPath: row.attachmentPath || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (row) => {
    const confirmed = await confirmDelete(`${entitySingular.toLowerCase()} "${row[idFieldName]}"`);
    if (!confirmed) return;

    try {
      if (row.attachmentPath) {
        await deleteDocument(row.attachmentPath);
      }
      await deleteRecord(collectionName, row.docId);
      if (editingDocId === row.docId) {
        resetForm();
      }
      await loadRecords();
      pushNotification(`${entitySingular} Deleted`, `${row[idFieldName]} removed.`);
      await showSuccess('Deleted', `${entitySingular} record deleted permanently.`);
    } catch (err) {
      showError(`Delete ${entitySingular} Failed`, err.message);
    }
  };

  const combinedSearch = (searchTerm || globalSearch).trim().toLowerCase();

  const filteredRecords = useMemo(() => {
    return records.filter((row) => {
      if (statusFilter && row.paymentStatus !== statusFilter) return false;
      if (methodFilter && row.paymentMethod !== methodFilter) return false;
      if (!combinedSearch) return true;
      const haystack = [
        row[idFieldName],
        row[partyNameField],
        row[refField],
        row.productName,
        row.paymentStatus,
        row.paymentMethod,
        row[dateField],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(combinedSearch);
    });
  }, [
    records,
    statusFilter,
    methodFilter,
    combinedSearch,
    idFieldName,
    partyNameField,
    refField,
    dateField,
  ]);

  const filteredTotal = useMemo(
    () =>
      filteredRecords
        .filter((r) => r.paymentStatus !== 'Cancelled')
        .reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0),
    [filteredRecords]
  );

  const columns = [
    {
      key: idFieldName,
      label: 'ID',
      cellClassName: 'cell-id',
      render: (row) => row[idFieldName] || '—',
    },
    {
      key: partyNameField,
      label: isSales ? 'Customer' : 'Supplier',
      cellClassName: 'cell-strong',
    },
    {
      key: refField,
      label: isSales ? 'Invoice #' : 'Ref #',
      cellClassName: 'mono',
    },
    {
      key: 'productName',
      label: isSales ? 'Product / Service' : 'Product',
    },
    {
      key: 'quantity',
      label: 'Qty',
      cellClassName: 'mono',
    },
    {
      key: 'totalAmount',
      label: 'Total Amount',
      cellClassName: `cell-amount ${isSales ? 'positive' : 'negative'}`,
      render: (row) => formatCurrency(row.totalAmount, settings.currency),
    },
    {
      key: 'paymentStatus',
      label: 'Status',
      render: (row) => (
        <span className={`badge ${getStatusBadgeClass(row.paymentStatus)}`}>
          {row.paymentStatus || '—'}
        </span>
      ),
    },
    {
      key: dateField,
      label: 'Date',
      render: (row) => formatDate(row[dateField]),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="row-actions">
          <button
            type="button"
            className="action-icon-btn view"
            onClick={() => setViewRecord(row)}
            title="View Details"
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="action-icon-btn edit"
            onClick={() => handleEdit(row)}
            title="Edit Record"
          >
            <Edit3 size={15} />
          </button>
          {isSales && (
            <button
              type="button"
              className="action-icon-btn invoice"
              onClick={() => exportInvoicePDF(row, settings)}
              title="Download PDF Invoice"
            >
              <FileText size={15} />
            </button>
          )}
          <button
            type="button"
            className="action-icon-btn delete"
            onClick={() => handleDelete(row)}
            title="Delete Record"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h2 className="card-title">{entitySingular} Management Form</h2>
              <p className="card-subtitle">
                {isSales
                  ? 'Manage customer sales invoices, tax, discounts, and revenue recognition.'
                  : 'Track supplier procurement orders, COGS inventory, and payment status.'}
              </p>
            </div>
          </div>

          <span className={`mode-pill ${editingDocId ? 'edit' : 'create'}`}>
            <CheckCircle2 size={14} />
            {editingDocId
              ? (isSales ? 'Editing Record' : `Editing ${formData[idFieldName]}`)
              : 'New Record Mode'}
          </span>
        </div>

        <form className="card-body" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            {!isSales && (
              <FormField
                label={idLabel}
                name={idFieldName}
                value={formData[idFieldName]}
                readOnly
                hint="Auto-Generated"
              />
            )}

            <FormField
              label={partyNameLabel}
              name={partyNameField}
              value={formData[partyNameField]}
              onChange={handleFieldChange}
              placeholder={`Enter ${partyNameLabel.toLowerCase()}`}
              required
              error={errors[partyNameField]}
            />

            <FormField
              label={partyContactLabel}
              name={partyContactField}
              value={formData[partyContactField]}
              onChange={handleFieldChange}
              placeholder="07XXXXXXXX or name@domain.com"
              error={errors[partyContactField]}
            />

            {!isSales && (
              <FormField
                label={refLabel}
                name={refField}
                value={formData[refField]}
                onChange={handleFieldChange}
                placeholder="PO / Supplier ref #"
                error={errors[refField]}
              />
            )}

            <FormField
              label={productLabel}
              name="productName"
              value={formData.productName}
              onChange={handleFieldChange}
              placeholder={`Enter ${productLabel.toLowerCase()}`}
              required
              error={errors.productName}
            />

            <FormField
              label={dateLabel}
              name={dateField}
              type="date"
              value={formData[dateField]}
              onChange={handleFieldChange}
              required
              error={errors[dateField]}
            />

            <FormField
              label="Quantity"
              name="quantity"
              type="number"
              min="1"
              step="1"
              value={formData.quantity}
              onChange={handleFieldChange}
              required
              error={errors.quantity}
            />

            <FormField
              label={`Unit Price (${settings.currency || 'USD'})`}
              name="unitPrice"
              type="number"
              min="0.01"
              step="0.01"
              value={formData.unitPrice}
              onChange={handleFieldChange}
              placeholder="0.00"
              required
              error={errors.unitPrice}
            />

            {isSales && (
              <FormField
                label={`Discount (${settings.currency || 'USD'})`}
                name="discount"
                type="number"
                min="0"
                step="0.01"
                value={formData.discount}
                onChange={handleFieldChange}
                error={errors.discount}
              />
            )}

            <FormField
              label="Tax (%)"
              name="tax"
              type="number"
              min="0"
              step="0.01"
              value={formData.tax}
              onChange={handleFieldChange}
              hint={`Tax: ${formatCurrency(totals.taxAmount, settings.currency)}`}
              error={errors.tax}
            />

            <FormField
              label="Total Amount"
              name="totalAmount"
              value={formatCurrency(totals.totalAmount, settings.currency)}
              readOnly
              hint="Auto-Calculated"
            />

            <FormField
              label="Payment Method"
              name="paymentMethod"
              type="select"
              value={formData.paymentMethod}
              onChange={handleFieldChange}
              options={PAYMENT_METHODS}
              required
              error={errors.paymentMethod}
            />

            <FormField
              label="Payment Status"
              name="paymentStatus"
              type="select"
              value={formData.paymentStatus}
              onChange={handleFieldChange}
              options={isSales ? PAYMENT_STATUSES : ['Paid', 'Pending', 'Partial', 'Cancelled']}
              required
              error={errors.paymentStatus}
            />

            <FileUploadField
              className="col-span-2"
              file={selectedFile}
              existingUrl={formData.attachmentUrl}
              existingName={formData.attachmentName}
              onFileSelect={setSelectedFile}
              onClearExisting={() =>
                setFormData((prev) => ({
                  ...prev,
                  attachmentUrl: '',
                  attachmentName: '',
                  attachmentPath: '',
                }))
              }
            />

            <FormField
              label="Description"
              name="description"
              type="textarea"
              value={formData.description}
              onChange={handleFieldChange}
              placeholder={`Order terms, delivery notes, or item breakdown...`}
              className="col-span-full"
            />
          </div>

          <div className="calc-summary-strip" style={{ marginTop: '18px' }}>
            <div className="calc-mini-item">
              <span className="calc-mini-label">Subtotal</span>
              <span className="calc-mini-value">
                {formatCurrency(totals.subtotal, settings.currency)}
              </span>
            </div>
            <div className="calc-mini-item">
              <span className="calc-mini-label">{isSales ? 'Discount' : 'Taxable Base'}</span>
              <span className="calc-mini-value">
                {formatCurrency(isSales ? totals.discount : totals.taxableBase, settings.currency)}
              </span>
            </div>
            <div className="calc-mini-item">
              <span className="calc-mini-label">Tax ({Number(formData.tax) || 0}%)</span>
              <span className="calc-mini-value">
                {formatCurrency(totals.taxAmount, settings.currency)}
              </span>
            </div>
            <div className="calc-mini-item">
              <span className="calc-mini-label">Net Total</span>
              <span className="calc-mini-value highlight">
                {formatCurrency(totals.totalAmount, settings.currency)}
              </span>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || Boolean(editingDocId)}
            >
              <PlusCircle size={17} />
              {submitting ? `Saving ${entitySingular}...` : `Save ${entitySingular}`}
            </button>

            <button
              type="button"
              className="btn btn-emerald"
              disabled={submitting || !editingDocId}
              onClick={handleUpdate}
            >
              <Save size={17} />
              {submitting ? `Updating ${entitySingular}...` : `Update ${entitySingular}`}
            </button>

            {isSales && (
              <button
                type="button"
                className="btn btn-cyan"
                disabled={submitting}
                onClick={handleGenerateInvoice}
              >
                <FileText size={17} />
                Generate Invoice
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={resetForm}
            >
              <RotateCcw size={16} />
              Clear Form
            </button>
          </div>
        </form>
      </section>

      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h3 className="card-title">{entityPlural} Records</h3>
              <p className="card-subtitle">
                Active Volume (excluding Cancelled):{' '}
                <strong className="mono" style={{ color: 'var(--accent-gold-bright)' }}>
                  {formatCurrency(filteredTotal, settings.currency)}
                </strong>
              </p>
            </div>
          </div>
        </div>

        <div className="card-body">
          <DataTable
            columns={columns}
            data={filteredRecords}
            loading={loading}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder={`Search ${entityPlural.toLowerCase()} by ID, ${isSales ? 'customer, invoice' : 'supplier, reference'}, product...`}
            filters={[
              {
                key: 'status',
                label: 'Statuses',
                value: statusFilter,
                onChange: setStatusFilter,
                options: isSales ? PAYMENT_STATUSES : ['Paid', 'Pending', 'Partial', 'Cancelled'],
              },
              {
                key: 'method',
                label: 'Methods',
                value: methodFilter,
                onChange: setMethodFilter,
                options: PAYMENT_METHODS,
              },
            ]}
            emptyTitle={`No ${entitySingular} Records Found`}
            emptyDescription={`Submit the ${entitySingular.toLowerCase()} form above to store records in Cloud Firestore.`}
          />
        </div>
      </section>

      <RecordModal
        open={Boolean(viewRecord)}
        title={viewRecord ? `${entitySingular} Details — ${viewRecord[idFieldName]}` : ''}
        subtitle={viewRecord?.productName}
        attachmentUrl={viewRecord?.attachmentUrl}
        attachmentName={viewRecord?.attachmentName}
        onClose={() => setViewRecord(null)}
        fields={
          viewRecord
            ? [
                { label: idLabel, value: viewRecord[idFieldName] },
                { label: partyNameLabel, value: viewRecord[partyNameField] },
                { label: partyContactLabel, value: viewRecord[partyContactField] },
                { label: refLabel, value: viewRecord[refField] },
                { label: productLabel, value: viewRecord.productName },
                { label: 'Quantity', value: String(viewRecord.quantity) },
                {
                  label: 'Unit Price',
                  value: formatCurrency(viewRecord.unitPrice, settings.currency),
                },
                ...(isSales
                  ? [
                      {
                        label: 'Discount',
                        value: formatCurrency(viewRecord.discount || 0, settings.currency),
                      },
                    ]
                  : []),
                {
                  label: 'Tax',
                  value: `${viewRecord.tax || 0}% (${formatCurrency(
                    viewRecord.taxAmount || 0,
                    settings.currency
                  )})`,
                },
                {
                  label: 'Total Amount',
                  value: formatCurrency(viewRecord.totalAmount, settings.currency),
                },
                { label: dateLabel, value: formatDate(viewRecord[dateField]) },
                { label: 'Payment Method', value: viewRecord.paymentMethod },
                { label: 'Payment Status', value: viewRecord.paymentStatus },
                { label: 'Description', value: viewRecord.description, fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
