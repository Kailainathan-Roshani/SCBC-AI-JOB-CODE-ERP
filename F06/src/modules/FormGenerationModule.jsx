import React, { useEffect } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import FormSheet from '../components/common/FormSheet';
import ModuleFooter from '../components/common/ModuleFooter';
import { useForm06 } from '../context/Form06Context';
import { downloadPdf, generateForm06Pdf } from '../utils/pdfGenerator';

export default function FormGenerationModule() {
  const { bundle, completion, saving, recordSubmission, goToStep, addFlash, registerSaveHandler } = useForm06();
  useEffect(() => registerSaveHandler(() => {
    addFlash('Use Record Submission to store this Form 06 notice in the history.', 'info');
    return null;
  }), [addFlash, registerSaveHandler]);

  const ready = completion['form-generation'];
  const reference = bundle.application?.referenceNumber || 'draft';

  const build = () => {
    try {
      return generateForm06Pdf(bundle);
    } catch (err) {
      addFlash(err.message || 'The PDF could not be generated.', 'error');
      return null;
    }
  };

  const onDownload = () => {
    const doc = build();
    if (!doc) return;
    downloadPdf(doc, `Form06-${reference}.pdf`);
    addFlash('Form 06 PDF downloaded.', 'success');
  };

  const onPrint = () => {
    window.print();
  };

  return (
    <div className="grid">
      <div className="glass no-print reveal">
        <div className="row between">
          <div className="row">
            <span className="card-icon" style={{ marginBottom: 0 }}><FileText size={20} /></span>
            <div>
              <h3 style={{ margin: 0 }}>Generate Form 06</h3>
              <small>The notice below is built from the company, issue, shareholder, allocation, and capital records.</small>
            </div>
          </div>
          <span className={`badge ${ready ? 'ok' : 'warn'}`}>{ready ? 'Ready to generate' : 'Sections incomplete'}</span>
        </div>
        {!ready && (
          <div className="notice">
            Complete company details, the share issue, at least one shareholder, one allocation, and the stated capital calculation. Documents are recommended before submission.
          </div>
        )}
        {!completion.documents && ready && (
          <div className="notice">Board resolution and allotment schedule have not both been uploaded.</div>
        )}
        <div className="actions" style={{ marginTop: '1rem' }}>
          <button type="button" className="btn btn-gold" onClick={onDownload}>
            <Download size={16} />
            Download PDF
          </button>
          <button type="button" className="btn" onClick={onPrint}>
            <Printer size={16} />
            Print Form
          </button>
          <button type="button" className="btn btn-green" disabled={saving || !ready} onClick={recordSubmission}>
            {saving ? <span className="spinner" /> : null}
            Record Submission
          </button>
        </div>
        <ModuleFooter
          showSave={false}
          continueLabel="Reports"
          saving={saving}
          onPrev={() => goToStep(5)}
          onContinue={() => goToStep(7)}
        />
      </div>
      <FormSheet bundle={bundle} />
    </div>
  );
}
