import DocumentUploader from '../DocumentUploader.jsx';
import { DOC_CATEGORIES } from '../../constants/f20Constants.js';

export default function Step3Documents({
  form, errors, disabled, appId, user, onDocumentsChange, ensureApplication,
}) {
  return (
    <>
      <h5 className="mb-1">Supporting Documents</h5>
      <p className="text-muted small mb-3">
        Upload supporting documents for this F20 record. Files are stored securely and linked to this application (SOP Section 7).
      </p>
      {DOC_CATEGORIES.map((cat) => (
        <DocumentUploader
          key={cat.key}
          category={cat.key}
          label={cat.label}
          required={cat.required}
          help={cat.help}
          items={form.documents?.[cat.key] || []}
          appId={appId}
          user={user}
          disabled={disabled}
          error={errors[`documents.${cat.key}`]}
          ensureApplication={ensureApplication}
          onChange={(items, note) => onDocumentsChange({ ...form.documents, [cat.key]: items }, note)}
        />
      ))}
    </>
  );
}
