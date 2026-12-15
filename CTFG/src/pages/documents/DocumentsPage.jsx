import { useState, useMemo } from 'react';
import {
  FolderLock,
  Upload,
  FileText,
  Image as ImageIcon,
  Download,
  Eye,
} from 'lucide-react';
import { COLLECTIONS, STORAGE_PATHS } from '../../services/firebase/collections';
import { useCollection } from '../../hooks/useCollection';
import { useApp } from '../../context/AppContext';
import {
  uploadAndCreateDocument,
  removeDocumentAndFile,
} from '../../services/documentService';
import { validateReadableUploadFile } from '../../services/firebase/storageHelpers';
import { confirmDelete } from '../../utils/confirmDialog';
import { formatDateTime, formatFileSize } from '../../utils/formatters';
import { validateFields } from '../../utils/validators';
import PageHeader from '../../components/common/PageHeader';
import SummaryStrip from '../../components/common/SummaryStrip';
import StatusBadge from '../../components/common/StatusBadge';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/modals/Modal';
import {
  InputField,
  SelectField,
  TextareaField,
  FileUploadField,
} from '../../components/forms/FormField';

const DOCUMENT_CATEGORIES = [
  'NIC Copy',
  'Business Registration',
  'Financial Statement',
  'Bank Statement',
  'Guarantee Agreement',
  'Supporting Document',
  'Employee Document',
];

const STORAGE_FOLDER_OPTIONS = [
  { value: STORAGE_PATHS.CUSTOMER_DOCUMENTS, label: STORAGE_PATHS.CUSTOMER_DOCUMENTS },
  { value: STORAGE_PATHS.APPLICATION_DOCUMENTS, label: STORAGE_PATHS.APPLICATION_DOCUMENTS },
  { value: STORAGE_PATHS.GUARANTEE_DOCUMENTS, label: STORAGE_PATHS.GUARANTEE_DOCUMENTS },
  { value: STORAGE_PATHS.EMPLOYEE_DOCUMENTS, label: STORAGE_PATHS.EMPLOYEE_DOCUMENTS },
];
const STORAGE_FOLDER_VALUES = STORAGE_FOLDER_OPTIONS.map(({ value }) => value);

export default function DocumentsPage() {
  const { addToast, activeOperator } = useApp();
  const { data: documents, loading } = useCollection(COLLECTIONS.DOCUMENTS);
  const { data: customers } = useCollection(COLLECTIONS.CUSTOMERS);
  const { data: applications } = useCollection(COLLECTIONS.APPLICATIONS);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({
    title: '',
    category: 'NIC Copy',
    storageFolder: STORAGE_PATHS.CUSTOMER_DOCUMENTS,
    customerId: '',
    customerName: '',
    applicationId: '',
    applicationNo: '',
    notes: '',
  });

  const actor = activeOperator?.fullName || 'System Operator';

  const summaryItems = useMemo(() => {
    const pdfCount = documents.filter((d) => d.contentType === 'application/pdf').length;
    const imgCount = documents.filter((d) => String(d.contentType || '').startsWith('image/')).length;
    const totalBytes = documents.reduce((acc, d) => acc + (Number(d.fileSize) || 0), 0);
    return [
      { label: 'Total Stored Files', value: documents.length, icon: FolderLock },
      { label: 'PDF Documents', value: pdfCount, icon: FileText, color: 'var(--gold)' },
      { label: 'Image Scans', value: imgCount, icon: ImageIcon, color: 'var(--emerald)' },
      { label: 'Storage Volume', value: formatFileSize(totalBytes), icon: Upload, color: 'var(--cyan)' },
    ];
  }, [documents]);

  const openUploadModal = () => {
    setFile(null);
    setProgress(0);
    setErrors({});
    setForm({
      title: '',
      category: 'NIC Copy',
      storageFolder: STORAGE_PATHS.CUSTOMER_DOCUMENTS,
      customerId: '',
      customerName: '',
      applicationId: '',
      applicationNo: '',
      notes: '',
    });
    setUploadModalOpen(true);
  };

  const handleCategoryChange = (category) => {
    let folder = STORAGE_PATHS.APPLICATION_DOCUMENTS;
    if (category === 'NIC Copy' || category === 'Business Registration') {
      folder = STORAGE_PATHS.CUSTOMER_DOCUMENTS;
    } else if (category === 'Guarantee Agreement') {
      folder = STORAGE_PATHS.GUARANTEE_DOCUMENTS;
    } else if (category === 'Employee Document') {
      folder = STORAGE_PATHS.EMPLOYEE_DOCUMENTS;
    }
    setForm((p) => ({ ...p, category, storageFolder: folder }));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateFields(form, {
      category: { required: true, dropdown: true, options: DOCUMENT_CATEGORIES },
      storageFolder: { required: true, dropdown: true, options: STORAGE_FOLDER_VALUES },
    });
    const fileError = await validateReadableUploadFile(file);
    if (Object.keys(formErrors).length) {
      setErrors({ ...formErrors, ...(fileError ? { file: fileError } : {}) });
      return;
    }
    if (fileError) {
      setErrors({ file: fileError });
      return;
    }

    setUploading(true);
    setProgress(5);
    try {
      await uploadAndCreateDocument(
        file,
        {
          title: form.title || file.name,
          category: form.category,
          storageFolder: form.storageFolder,
          customerId: form.customerId,
          customerName: form.customerName,
          applicationId: form.applicationId,
          applicationNo: form.applicationNo,
          notes: form.notes,
          uploadedBy: actor,
        },
        { onProgress: (pct) => setProgress(pct), actor }
      );
      addToast(`Document "${file.name}" uploaded to Firebase Storage.`, 'success', 'Upload Complete');
      setUploadModalOpen(false);
    } catch (err) {
      addToast(err.message || 'Document upload failed.', 'error', 'Upload Failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (row) => {
    const ok = await confirmDelete(`document "${row.fileName}" from Firebase Storage and Firestore`);
    if (!ok) return;
    try {
      await removeDocumentAndFile(row, actor);
      addToast(`Document "${row.fileName}" deleted.`, 'success', 'Document Deleted');
    } catch (err) {
      addToast(err.message || 'Failed to delete document.', 'error', 'Delete Error');
    }
  };

  const handleDownload = (row) => {
    if (!row.downloadUrl) return;
    const link = document.createElement('a');
    link.href = row.downloadUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = row.fileName || 'document';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns = [
    {
      key: 'fileName',
      header: 'Document Name',
      sortable: true,
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.title || row.fileName}</div>
          <small className="mono">{row.fileName}</small>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      sortable: true,
      render: (row) => <StatusBadge status={row.category} variant="cyan" />,
    },
    {
      key: 'customerName',
      header: 'Linked Entity',
      render: (row) => (
        <div>
          <div>{row.customerName || '—'}</div>
          {row.applicationNo && <small className="mono">{row.applicationNo}</small>}
        </div>
      ),
    },
    {
      key: 'fileSize',
      header: 'Size / Type',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono">{formatFileSize(row.fileSize)}</div>
          <small>{row.contentType || 'file'}</small>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Uploaded',
      sortable: true,
      render: (row) => (
        <div>
          <div className="mono">{formatDateTime(row.createdAt)}</div>
          <small>{row.uploadedBy || 'System'}</small>
        </div>
      ),
    },
  ];

  const isPdf = (doc) => doc?.contentType === 'application/pdf';
  const isImage = (doc) => String(doc?.contentType || '').startsWith('image/');

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Operations', 'Document Management']}
        title="Document Vault & Management"
        subtitle="Upload, preview PDFs/images, download, and manage encrypted files in Firebase Storage."
        count={documents.length}
        actions={
          <button type="button" className="btn btn-gold" onClick={openUploadModal}>
            <Upload size={16} />
            <span>Upload Document</span>
          </button>
        }
      />

      <SummaryStrip items={summaryItems} />

      <DataTable
        data={documents}
        columns={columns}
        loading={loading}
        searchPlaceholder="Search by document title, filename, category, customer, application no..."
        searchKeys={['title', 'fileName', 'category', 'customerName', 'applicationNo', 'storagePath']}
        filters={[{ key: 'category', label: 'Categories', options: DOCUMENT_CATEGORIES }]}
        onDelete={handleDelete}
        renderRowActions={(row) => (
          <>
            <button
              type="button"
              className="ctfg-icon-action"
              title="Preview Document"
              onClick={() => setPreviewDoc(row)}
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              className="ctfg-icon-action ok"
              title="Download Document"
              onClick={() => handleDownload(row)}
            >
              <Download size={14} />
            </button>
          </>
        )}
        emptyIcon={FolderLock}
        emptyTitle="Document Vault Is Empty"
        emptyDescription="Upload NIC copies, business registrations, financial statements, bank statements, or guarantee agreements to Firebase Storage."
        emptyActionLabel="Upload First Document"
        onEmptyAction={openUploadModal}
      />

      <Modal
        open={uploadModalOpen}
        onClose={() => !uploading && setUploadModalOpen(false)}
        feature="Document"
        title="Upload Document to Firebase Storage"
        subtitle="Files are validated for type and 10 MB size ceiling before encrypted upload."
        size="lg"
      >
        <form onSubmit={handleUploadSubmit}>
          <div className="grid g2">
            <InputField
              label="Document Title"
              value={form.title}
              onChange={(val) => setForm((p) => ({ ...p, title: val }))}
              placeholder="Defaults to original filename if left blank"
            />
            <SelectField
              label="Document Category"
              required
              value={form.category}
              onChange={handleCategoryChange}
              options={DOCUMENT_CATEGORIES}
              error={errors.category}
            />
            <SelectField
              label="Storage Path Folder"
              required
              value={form.storageFolder}
              onChange={(val) => setForm((p) => ({ ...p, storageFolder: val }))}
              options={STORAGE_FOLDER_OPTIONS}
              error={errors.storageFolder}
            />
            <SelectField
              label="Link Customer (Optional)"
              value={form.customerId}
              onChange={(customerId) => {
                const found = customers.find((c) => c.id === customerId);
                setForm((p) => ({
                  ...p,
                  customerId,
                  customerName: found ? found.fullName : '',
                }));
              }}
              options={customers.map((c) => ({
                value: c.id,
                label: c.fullName,
              }))}
              placeholder="Select customer..."
            />
            <SelectField
              label="Link Application (Optional)"
              value={form.applicationId}
              onChange={(applicationId) => {
                const found = applications.find((a) => a.id === applicationId);
                setForm((p) => ({
                  ...p,
                  applicationId,
                  applicationNo: found ? found.applicationNo : '',
                }));
              }}
              options={applications.map((a) => ({
                value: a.id,
                label: a.customerName || a.guaranteeType,
              }))}
              placeholder="Select application..."
            />
            <TextareaField
              label="Document Description / Remarks"
              value={form.notes}
              onChange={(val) => setForm((p) => ({ ...p, notes: val }))}
              rows={2}
            />
            <FileUploadField
              label="Select File"
              required
              file={file}
              onFileSelect={(selected) => {
                setFile(selected);
                setErrors({});
              }}
              error={errors.file}
              progress={progress}
              uploading={uploading}
            />
          </div>

          <div className="ctfg-form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setUploadModalOpen(false)}
              disabled={uploading}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-gold" disabled={uploading}>
              {uploading ? `Uploading (${progress}%)...` : 'Upload & Save Document'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        feature="Document"
        title={previewDoc?.title || previewDoc?.fileName || 'Document Preview'}
        subtitle={
          previewDoc
            ? `${previewDoc.category} • ${formatFileSize(previewDoc.fileSize)} • Path: ${previewDoc.storagePath}`
            : ''
        }
        size="lg"
      >
        {previewDoc && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {isPdf(previewDoc) ? (
              <iframe title={previewDoc.fileName} src={previewDoc.downloadUrl} className="preview-frame" />
            ) : isImage(previewDoc) ? (
              <img src={previewDoc.downloadUrl} alt={previewDoc.fileName} className="ctfg-preview-img" />
            ) : (
              <div className="ctfg-empty">
                <FileText size={36} color="#22D3EE" />
                <h3>Inline Preview Not Supported</h3>
                <p>
                  File type <code>{previewDoc.contentType}</code> can be downloaded directly below.
                </p>
              </div>
            )}

            <div className="ctfg-form-actions">
              <button type="button" className="btn" onClick={() => setPreviewDoc(null)}>
                Close
              </button>
              <button type="button" className="btn btn-green" onClick={() => handleDownload(previewDoc)}>
                <Download size={16} />
                <span>Download File</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
