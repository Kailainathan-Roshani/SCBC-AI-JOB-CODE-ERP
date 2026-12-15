import { useState } from 'react';
import UploadCard from '../components/UploadCard';
import { DOC_TYPES } from '../data/options';
import { isFirebaseConfigured } from '../firebase';

const CORE_DOC_SLOTS = DOC_TYPES.slice(0, 6);

export default function Documents({ documents = [], onChange }) {
  const [customType, setCustomType] = useState(DOC_TYPES[6]);
  const configured = isFirebaseConfigured();

  const handleUploaded = (docEntry) => {
    const filtered = documents.filter((d) => d.docType !== docEntry.docType);
    onChange([...filtered, docEntry]);
  };

  const handleExtraUploaded = (docEntry) => {
    onChange([...documents, docEntry]);
  };

  const handleRemove = (target) => {
    onChange(
      documents.filter(
        (d) =>
          !(
            d.docType === target.docType &&
            d.storagePath === target.storagePath &&
            d.fileName === target.fileName
          )
      )
    );
  };

  const extraDocs = documents.filter((d) => !CORE_DOC_SLOTS.includes(d.docType));

  return (
    <div>
      {!configured && (
        <div className="notice">
          Firebase Storage credentials are currently set to placeholder values in{' '}
          <code>.env</code>. Configure valid <code>VITE_FIREBASE_*</code> variables to
          upload files directly to Firebase Storage.
        </div>
      )}

      <div className="document-grid">
        {CORE_DOC_SLOTS.map((docType) => {
          const matched = documents.find((d) => d.docType === docType) || null;
          return (
            <UploadCard
              key={docType}
              docType={docType}
              uploadedDoc={matched}
              onUploaded={handleUploaded}
              onRemove={handleRemove}
            />
          );
        })}
      </div>

      <div className="panel-card" style={{ marginTop: '1.25rem' }}>
        <div className="expense-head">
          <h3>Additional Supporting Document</h3>
          <span className="badge muted">{documents.length} uploaded</span>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Document Category</label>
            <select value={customType} onChange={(e) => setCustomType(e.target.value)}>
              {DOC_TYPES.map((dt) => (
                <option key={dt} value={dt}>
                  {dt}
                </option>
              ))}
            </select>
          </div>
          <UploadCard
            docType={customType}
            uploadedDoc={null}
            onUploaded={handleExtraUploaded}
          />
        </div>

        {extraDocs.length > 0 && (
          <div className="document-grid" style={{ marginTop: '1rem' }}>
            {extraDocs.map((docItem, idx) => (
              <UploadCard
                key={`${docItem.storagePath}-${idx}`}
                docType={docItem.docType}
                uploadedDoc={docItem}
                onUploaded={handleExtraUploaded}
                onRemove={handleRemove}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
