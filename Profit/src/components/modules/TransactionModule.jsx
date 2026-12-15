import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  PlusCircle,
  RotateCcw,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import { PAYMENT_METHODS } from '../../constants/options';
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
import { formatCurrency, formatDate, generateId, getTodayISO, roundMoney } from '../../utils/formatters';
import {
  isBlank,
  validateDate,
  validatePositiveNumber,
  validateSelection,
} from '../../utils/validators';
import DataTable from '../common/DataTable';
import FileUploadField from '../common/FileUploadField';
import FormField from '../common/FormField';
import RecordModal from '../common/RecordModal';

export default function TransactionModule({
  collectionName,
  storageFolder,
  entitySingular,
  entityPlural,
  idFieldName,
  idLabel,
  idPrefix,
  titleFieldLabel,
  categoryFieldLabel,
  amountFieldLabel,
  dateFieldName,
  dateFieldLabel,
  categories,
  icon: Icon,
  amountTone = 'positive',
}) {
  const { settings, globalSearch, pushNotification } = useSettings();

  const buildInitialForm = useCallback(
    () => ({
      [idFieldName]: generateId(idPrefix),
      title: '',
      category: '',
      amount: '',
      paymentMethod: '',
      [dateFieldName]: getTodayISO(),
      referenceNumber: '',
      description: '',
      attachmentUrl: '',
      attachmentName: '',
      attachmentPath: '',
    }),
    [idFieldName, idPrefix, dateFieldName]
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
  const [categoryFilter, setCategoryFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [viewRecord, setViewRecord] = useState(null);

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

  useEffect(() => {
    if (!editingDocId) {
      setFormData((prev) => ({
        ...prev,
        [idFieldName]: generateId(idPrefix),
      }));
    }
  }, [idPrefix, idFieldName, editingDocId]);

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
    if (isBlank(formData.title)) {
      nextErrors.title = `${titleFieldLabel} is required.`;
    }
    const categoryError = validateSelection(formData.category, categories, categoryFieldLabel);
    if (categoryError) nextErrors.category = categoryError;
    const amountError = validatePositiveNumber(formData.amount, amountFieldLabel);
    if (amountError) {
      nextErrors.amount = amountError;
    }
    const paymentError = validateSelection(formData.paymentMethod, PAYMENT_METHODS, 'Payment Method');
    if (paymentError) nextErrors.paymentMethod = paymentError;
    const dateError = validateDate(formData[dateFieldName], dateFieldLabel);
    if (dateError) nextErrors[dateFieldName] = dateError;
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

    return {
      [idFieldName]: formData[idFieldName].trim(),
      title: formData.title.trim(),
      category: formData.category,
      amount: roundMoney(Number(formData.amount)),
      paymentMethod: formData.paymentMethod,
      [dateFieldName]: formData[dateFieldName],
      referenceNumber: formData.referenceNumber.trim(),
      description: formData.description.trim(),
      ...attachment,
    };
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
      pushNotification(`${entitySingular} Recorded`, `${payload.title} (${payload[idFieldName]})`);
      resetForm();
      await showSuccess(
        `${entitySingular} Saved`,
        `${entitySingular} "${payload.title}" was stored in Cloud Firestore.`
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
      pushNotification(`${entitySingular} Updated`, `${payload.title} (${payload[idFieldName]})`);
      resetForm();
      await showSuccess(
        `${entitySingular} Updated`,
        `${entitySingular} "${payload.title}" has been updated in Cloud Firestore.`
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

  const handleEdit = (row) => {
    setEditingDocId(row.docId);
    setSelectedFile(null);
    setErrors({});
    setFormData({
      [idFieldName]: row[idFieldName] || '',
      title: row.title || '',
      category: row.category || '',
      amount: row.amount ?? '',
      paymentMethod: row.paymentMethod || '',
      [dateFieldName]: row[dateFieldName] || getTodayISO(),
      referenceNumber: row.referenceNumber || '',
      description: row.description || '',
      attachmentUrl: row.attachmentUrl || '',
      attachmentName: row.attachmentName || '',
      attachmentPath: row.attachmentPath || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (row) => {
    const confirmed = await confirmDelete(`${entitySingular.toLowerCase()} "${row.title}"`);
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
      pushNotification(`${entitySingular} Deleted`, `${row.title} removed from ledger.`);
      await showSuccess('Deleted', `${entitySingular} record has been permanently deleted.`);
    } catch (err) {
      showError(`Delete ${entitySingular} Failed`, err.message);
    }
  };

  const combinedSearch = (searchTerm || globalSearch).trim().toLowerCase();

  const filteredRecords = useMemo(() => {
    return records.filter((row) => {
      if (categoryFilter && row.category !== categoryFilter) return false;
      if (methodFilter && row.paymentMethod !== methodFilter) return false;
      if (!combinedSearch) return true;
      const haystack = [
        row[idFieldName],
        row.title,
        row.category,
        row.paymentMethod,
        row.referenceNumber,
        row.description,
        row[dateFieldName],
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(combinedSearch);
    });
  }, [records, categoryFilter, methodFilter, combinedSearch, idFieldName, dateFieldName]);

  const totalFilteredAmount = useMemo(
    () =>
      roundMoney(
        filteredRecords.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
      ),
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
      key: 'title',
      label: titleFieldLabel,
      cellClassName: 'cell-strong',
    },
    {
      key: 'category',
      label: 'Category',
      render: (row) => <span className="badge badge-cyan">{row.category || '—'}</span>,
    },
    {
      key: 'amount',
      label: 'Amount',
      cellClassName: `cell-amount ${amountTone}`,
      render: (row) => formatCurrency(row.amount, settings.currency),
    },
    {
      key: 'paymentMethod',
      label: 'Payment Method',
      render: (row) => <span className="badge badge-slate">{row.paymentMethod || '—'}</span>,
    },
    {
      key: dateFieldName,
      label: 'Date',
      render: (row) => formatDate(row[dateFieldName]),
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
            title="View Record"
            aria-label={`View ${row.title}`}
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="action-icon-btn edit"
            onClick={() => handleEdit(row)}
            title="Edit Record"
            aria-label={`Edit ${row.title}`}
          >
            <Edit3 size={15} />
          </button>
          <button
            type="button"
            className="action-icon-btn delete"
            onClick={() => handleDelete(row)}
            title="Delete Record"
            aria-label={`Delete ${row.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Form Card */}
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <Icon size={20} />
            </div>
            <div>
              <h2 className="card-title">{entitySingular} Entry Form</h2>
              <p className="card-subtitle">
                Record, validate, and sync {entitySingular.toLowerCase()} transactions with Cloud Firestore.
              </p>
            </div>
          </div>

          <span className={`mode-pill ${editingDocId ? 'edit' : 'create'}`}>
            <CheckCircle2 size={14} />
            {editingDocId ? `Editing ${formData[idFieldName]}` : 'New Record Mode'}
          </span>
        </div>

        <form className="card-body" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <FormField
              label={idLabel}
              name={idFieldName}
              value={formData[idFieldName]}
              readOnly
              hint="Auto-Generated"
            />

            <FormField
              label={titleFieldLabel}
              name="title"
              value={formData.title}
              onChange={handleFieldChange}
              placeholder={`Enter ${titleFieldLabel.toLowerCase()}`}
              required
              error={errors.title}
            />

            <FormField
              label={categoryFieldLabel}
              name="category"
              type="select"
              value={formData.category}
              onChange={handleFieldChange}
              options={categories}
              required
              error={errors.category}
            />

            <FormField
              label={`${amountFieldLabel} (${settings.currency || 'USD'})`}
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              value={formData.amount}
              onChange={handleFieldChange}
              placeholder="0.00"
              required
              error={errors.amount}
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
              label={dateFieldLabel}
              name={dateFieldName}
              type="date"
              value={formData[dateFieldName]}
              onChange={handleFieldChange}
              required
              error={errors[dateFieldName]}
            />

            <FormField
              label="Reference Number"
              name="referenceNumber"
              value={formData.referenceNumber}
              onChange={handleFieldChange}
              placeholder="Bank ref, receipt #, or voucher ID"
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
              placeholder={`Add audit notes or details for this ${entitySingular.toLowerCase()}...`}
              className="col-span-full"
            />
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

            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={resetForm}
            >
              <RotateCcw size={16} />
              Clear Form
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={submitting}
              onClick={resetForm}
            >
              <XCircle size={16} />
              Cancel
            </button>
          </div>
        </form>
      </section>

      {/* Records Table Card */}
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div>
              <h3 className="card-title">{entitySingular} Records Ledger</h3>
              <p className="card-subtitle">
                Filtered Total:{' '}
                <strong className="mono" style={{ color: 'var(--accent-gold-bright)' }}>
                  {formatCurrency(totalFilteredAmount, settings.currency)}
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
            searchPlaceholder={`Search ${entityPlural.toLowerCase()} by ID, title, category, reference...`}
            filters={[
              {
                key: 'category',
                label: 'Categories',
                value: categoryFilter,
                onChange: setCategoryFilter,
                options: categories,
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
            emptyDescription={`No ${entityPlural.toLowerCase()} matched your search or no records exist in Cloud Firestore yet.`}
          />
        </div>
      </section>

      <RecordModal
        open={Boolean(viewRecord)}
        title={viewRecord ? `${entitySingular} Details — ${viewRecord[idFieldName]}` : ''}
        subtitle={viewRecord?.title}
        attachmentUrl={viewRecord?.attachmentUrl}
        attachmentName={viewRecord?.attachmentName}
        onClose={() => setViewRecord(null)}
        fields={
          viewRecord
            ? [
                { label: idLabel, value: viewRecord[idFieldName] },
                { label: titleFieldLabel, value: viewRecord.title },
                { label: categoryFieldLabel, value: viewRecord.category },
                {
                  label: amountFieldLabel,
                  value: formatCurrency(viewRecord.amount, settings.currency),
                },
                { label: 'Payment Method', value: viewRecord.paymentMethod },
                { label: dateFieldLabel, value: formatDate(viewRecord[dateFieldName]) },
                { label: 'Reference Number', value: viewRecord.referenceNumber },
                { label: 'Description', value: viewRecord.description, fullWidth: true },
              ]
            : []
        }
      />
    </div>
  );
}
