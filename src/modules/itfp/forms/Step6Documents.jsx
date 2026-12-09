import DocumentSection from '../components/DocumentSection.jsx';

export default function Step6Documents({
  filingId,
  docs,
  employers,
  locked,
  settings,
  onUpload,
  onDelete,
  onSaveDraftFirst,
}) {
  return (
    <div className="itfp-card">
      <h3 style={{ marginTop: 0, fontSize: 16 }}>Step 6 – Supporting Documents</h3>
      <DocumentSection
        filingId={filingId}
        docs={docs}
        employers={employers}
        locked={locked}
        t10Mandatory={settings?.t10Mandatory !== false}
        maxFileSize={settings?.maxFileSize}
        onUpload={onUpload}
        onDelete={onDelete}
        onSaveDraftFirst={onSaveDraftFirst}
      />
    </div>
  );
}
