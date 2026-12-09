import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, Save } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal.jsx';
import F03ApprovalForm from '../components/F03ApprovalForm.jsx';
import F03CompanyForm from '../components/F03CompanyForm.jsx';
import F03DirectorManager from '../components/F03DirectorManager.jsx';
import F03DocumentManager from '../components/F03DocumentManager.jsx';
import F03History from '../components/F03History.jsx';
import F03PaymentForm from '../components/F03PaymentForm.jsx';
import F03PriorApprovalForm from '../components/F03PriorApprovalForm.jsx';
import F03ProposedNamesForm from '../components/F03ProposedNamesForm.jsx';
import F03Remarks from '../components/F03Remarks.jsx';
import F03RocSubmissionForm from '../components/F03RocSubmissionForm.jsx';
import F03SpecialResolutionForm from '../components/F03SpecialResolutionForm.jsx';
import F03WorkflowStatus from '../components/F03WorkflowStatus.jsx';
import Toast from '../components/Toast.jsx';
import { useF03User } from '../context/F03UserContext.jsx';
import {
  listApplicationDocuments,
  removeF03Document,
  replaceF03Document,
  uploadF03Document,
} from '../services/f03DocumentService.js';
import { listApplicationHistory } from '../services/f03HistoryService.js';
import {
  addRemark,
  changeApplicationStatus,
  createApplication,
  findDuplicateByRegNumber,
  getApplication,
  listActiveStaffUsers,
  listRemarks,
  updateApplication,
} from '../services/f03Service.js';
import {
  APPROVAL_STATUSES,
  COMPANY_TYPES,
  HISTORY_ACTIONS,
  LOCKED_STATUSES,
  MEETING_TYPES,
  PAYMENT_STATUSES,
  PRIOR_APPROVAL_STATUSES,
  ROLES,
  SUBMISSION_METHODS,
} from '../utils/f03Constants.js';
import {
  emptyDirector,
  normalizeRegNumber,
  validateCompanyDetails,
  validateDirectors,
  validatePayment,
  validatePriorApproval,
  validateProposedNames,
  validateRocSubmission,
  validateSpecialResolution,
  validateStatusTransition,
} from '../utils/f03Validation.js';
import { formatDateTime } from '../utils/formatters.js';

const SECTIONS = [
  { id: 'company', label: '1. Company & Names' },
  { id: 'prior', label: '2. Prior Approval & SR' },
  { id: 'directors', label: '3. Directors' },
  { id: 'roc', label: '4. ROC Submission & Payment' },
  { id: 'approval', label: '5. Approval & Workflow' },
  { id: 'docs', label: '6. Documents' },
  { id: 'remarks', label: '7. Remarks & History' },
];

function createEmptyApplication(staffName) {
  return {
    applicationId: '',
    currentStatus: 'Draft',
    previousStatus: '',
    companyDetails: {
      companyName: '',
      registrationNumber: '',
      dateOfIncorporation: '',
      registeredOfficeAddress: '',
      companyType: COMPANY_TYPES[0],
      secretaryName: '',
      secretaryRegNumber: '',
      secretaryContactNumber: '',
      secretaryEmail: '',
      assignedStaff: staffName || '',
    },
    proposedNames: {
      proposedName1: '',
      proposedName2: '',
      proposedName3: '',
      reasonForChange: '',
      remarks: '',
    },
    priorApproval: {
      priorApprovalRequired: 'Not Confirmed',
      priorApprovalStatus: PRIOR_APPROVAL_STATUSES[0],
      priorApprovalRefNumber: '',
      priorApprovalDate: '',
      approvedProposedName: '',
      remarks: '',
    },
    specialResolution: {
      specialResolutionPassed: 'No',
      resolutionDate: '',
      meetingType: MEETING_TYPES[0],
      meetingReference: '',
      resolutionDetails: '',
      internalRemarks: '',
    },
    directors: [emptyDirector()],
    rocSubmission: {
      submittedToRoc: 'No',
      rocSubmissionDate: '',
      rocReferenceNumber: '',
      submissionMethod: SUBMISSION_METHODS[0],
      submittedDocuments: '',
      responsibleStaff: staffName || '',
      submissionRemarks: '',
    },
    paymentDetails: {
      paymentRequired: 'Not Confirmed',
      paymentStatus: PAYMENT_STATUSES[4],
      paymentAmount: '',
      paymentDate: '',
      paymentReferenceNumber: '',
      paymentRemarks: '',
    },
    approvalDetails: {
      approvalStatus: APPROVAL_STATUSES[0],
      approvalDate: '',
      approvedCompanyName: '',
      approvalReferenceNumber: '',
      publicNoticeRequired: 'Not Confirmed',
      publicNoticeDate: '',
      finalRemarks: '',
    },
  };
}

export default function F03ApplicationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { uid, name, role } = useF03User();
  const actor = { uid, name, role };

  const [section, setSection] = useState('company');
  const [app, setApp] = useState(() => createEmptyApplication(name));
  const [docId, setDocId] = useState(id || null);
  const [staffList, setStaffList] = useState([]);
  const [docs, setDocs] = useState([]);
  const [remarks, setRemarks] = useState([]);
  const [history, setHistory] = useState([]);
  const [errors, setErrors] = useState({});
  const [duplicateApp, setDuplicateApp] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const [transitionTarget, setTransitionTarget] = useState('');
  const [transitionRemark, setTransitionRemark] = useState('');
  const [transitionBusy, setTransitionBusy] = useState(false);

  const locked = LOCKED_STATUSES.includes(app.currentStatus) && role !== ROLES.ADMIN;

  useEffect(() => {
    listActiveStaffUsers().then(setStaffList);
  }, []);

  const loadAuxData = async (targetDocId) => {
    if (!targetDocId) return;
    const [dRows, rRows, hRows] = await Promise.all([
      listApplicationDocuments(targetDocId),
      listRemarks(targetDocId),
      listApplicationHistory(targetDocId),
    ]);
    setDocs(dRows);
    setRemarks(rRows);
    setHistory(hRows);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!id) {
        setApp(createEmptyApplication(name));
        setDocId(null);
        setDocs([]);
        setRemarks([]);
        setHistory([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const loaded = await getApplication(id);
        if (cancelled) return;
        if (loaded) {
          setApp({
            ...createEmptyApplication(name),
            ...loaded,
            directors: Array.isArray(loaded.directors) && loaded.directors.length
              ? loaded.directors
              : [emptyDirector()],
          });
          setDocId(loaded.id);
          await loadAuxData(loaded.id);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  // Duplicate registration number check
  useEffect(() => {
    const reg = normalizeRegNumber(app.companyDetails?.registrationNumber);
    if (!reg) {
      setDuplicateApp(null);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      findDuplicateByRegNumber(reg, docId).then((dup) => {
        if (!cancelled) setDuplicateApp(dup);
      });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [app.companyDetails?.registrationNumber, docId]);

  const updateGroup = (group, field, value) => {
    if (locked) return;
    setApp((prev) => ({
      ...prev,
      [group]: { ...(prev[group] || {}), [field]: value },
    }));
  };

  const addDirector = () => {
    if (locked) return;
    setApp((prev) => ({ ...prev, directors: [...prev.directors, emptyDirector()] }));
  };

  const removeDirector = (idx) => {
    if (locked || app.directors.length <= 1) return;
    setApp((prev) => ({ ...prev, directors: prev.directors.filter((_, i) => i !== idx) }));
  };

  const changeDirector = (idx, field, value) => {
    if (locked) return;
    setApp((prev) => {
      const next = [...prev.directors];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, directors: next };
    });
  };

  const buildPayload = () => ({
    companyDetails: app.companyDetails,
    proposedNames: app.proposedNames,
    priorApproval: app.priorApproval,
    specialResolution: app.specialResolution,
    directors: app.directors,
    rocSubmission: app.rocSubmission,
    paymentDetails: app.paymentDetails,
    approvalDetails: app.approvalDetails,
  });

  const validateForSave = () => {
    const isDraft = app.currentStatus === 'Draft';
    const errs = {
      ...validateCompanyDetails(app.companyDetails, { isDraft: true }),
      ...validateProposedNames(app.proposedNames, { isDraft }),
      ...validatePriorApproval(app.priorApproval, app.currentStatus),
      ...validateSpecialResolution(app.specialResolution, docs, { isDraft: true }),
      ...validateDirectors(app.directors, { isDraft: true }),
      ...validateRocSubmission(app.rocSubmission, docs, { targetStatus: 'Draft' }),
      ...validatePayment(app.paymentDetails),
    };
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async ({ actionType, description } = {}) => {
    if (locked) return null;
    if (duplicateApp) {
      setToast({ type: 'error', message: 'Cannot save: Duplicate Company Registration Number exists.' });
      setSection('company');
      return null;
    }
    if (!validateForSave()) {
      setToast({ type: 'error', message: 'Please fix the highlighted validation errors.' });
      return null;
    }

    setSaving(true);
    try {
      const payload = buildPayload();
      if (!docId) {
        const created = await createApplication(payload, actor);
        setDocId(created.id);
        setApp((prev) => ({ ...prev, applicationId: created.applicationId }));
        setToast({ type: 'success', message: `Draft saved (${created.applicationId}).` });
        navigate(`/f03/applications/${created.id}/edit`, { replace: true });
        return created.id;
      } else {
        await updateApplication(docId, payload, actor, { actionType, description });
        await loadAuxData(docId);
        setToast({ type: 'success', message: 'Application changes saved.' });
        return docId;
      }
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Save failed.' });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleTransitionRequest = (targetStatus) => {
    const check = validateStatusTransition(app.currentStatus, targetStatus, {
      app,
      docs,
      remark: targetStatus === 'Rejected' || targetStatus === 'Resubmission Required' ? 'PENDING_INPUT' : '',
      role,
    });
    if (!check.valid) {
      setErrors(check.errors);
      setToast({
        type: 'error',
        message: Object.values(check.errors)[0] || 'Required stage fields or documents are incomplete.',
      });
      return;
    }
    setTransitionRemark('');
    setTransitionTarget(targetStatus);
  };

  const confirmTransition = async () => {
    if (!transitionTarget) return;
    const check = validateStatusTransition(app.currentStatus, transitionTarget, {
      app,
      docs,
      remark: transitionRemark,
      role,
    });
    if (!check.valid) {
      setErrors(check.errors);
      setToast({ type: 'error', message: Object.values(check.errors)[0] });
      return;
    }

    setTransitionBusy(true);
    try {
      let targetDocId = docId;
      if (!targetDocId) {
        targetDocId = await handleSave();
        if (!targetDocId) return;
      }
      const remarkType =
        transitionTarget === 'Rejected'
          ? 'Rejection Reason'
          : transitionTarget === 'Resubmission Required'
          ? 'Correction Required'
          : transitionTarget === 'Completed'
          ? 'Completion Note'
          : 'General Remark';

      await changeApplicationStatus({
        docId: targetDocId,
        payload: buildPayload(),
        fromStatus: app.currentStatus,
        toStatus: transitionTarget,
        remark: transitionRemark,
        remarkType,
        actor,
      });

      const refreshed = await getApplication(targetDocId);
      if (refreshed) setApp((prev) => ({ ...prev, ...refreshed }));
      await loadAuxData(targetDocId);
      setTransitionTarget('');
      setTransitionRemark('');
      setToast({ type: 'success', message: `Status updated to "${transitionTarget}".` });
    } catch (err) {
      setToast({ type: 'error', message: err?.message || 'Could not update status.' });
    } finally {
      setTransitionBusy(false);
    }
  };

  const handleUploadDoc = async (file, category, directorName) => {
    const uploaded = await uploadF03Document({
      applicationId: docId,
      file,
      category,
      directorName,
      actor,
    });
    setDocs((prev) => [uploaded, ...prev]);
    setHistory(await listApplicationHistory(docId));
    setToast({ type: 'success', message: `Uploaded ${file.name}.` });
  };

  const handleReplaceDoc = async (existingDoc, file) => {
    const updated = await replaceF03Document({
      existingDoc,
      applicationId: docId,
      file,
      actor,
    });
    setDocs((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    setHistory(await listApplicationHistory(docId));
    setToast({ type: 'success', message: `Replaced with ${file.name}.` });
  };

  const handleRemoveDoc = async (docItem) => {
    await removeF03Document({ docItem, applicationId: docId, actor });
    setDocs((prev) => prev.filter((d) => d.id !== docItem.id));
    setHistory(await listApplicationHistory(docId));
    setToast({ type: 'success', message: 'Document removed.' });
  };

  const handleAddRemark = async ({ remark, remarkType }) => {
    if (!docId) {
      setToast({ type: 'error', message: 'Save the application draft first before adding remarks.' });
      return;
    }
    await addRemark({ applicationId: docId, remark, remarkType, actor });
    await loadAuxData(docId);
    setToast({ type: 'success', message: 'Remark added.' });
  };

  if (loading) {
    return <div className="f03-card">Loading F03 application...</div>;
  }

  return (
    <div>
      <div className="f03-page-head">
        <div>
          <h2>
            {docId
              ? `Edit F03 Application — ${app.applicationId || docId}`
              : 'New F03 Company Name Change Application'}
          </h2>
          <p>
            {app.companyDetails?.companyName || 'New Draft'} · Last Updated: {formatDateTime(app.updatedAt)}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="f03-btn"
            onClick={() => navigate(docId ? `/f03/applications/${docId}` : '/f03/records')}
          >
            <ArrowLeft size={14} /> {docId ? 'View Details' : 'Back to Records'}
          </button>
          {!locked && (
            <button
              type="button"
              className="f03-btn f03-btn-gold"
              disabled={saving}
              onClick={() => handleSave()}
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Draft / Changes'}
            </button>
          )}
        </div>
      </div>

      {locked && (
        <div className="f03-alert f03-alert-warn">
          <Lock size={16} />
          <div>
            This application is <strong>{app.currentStatus}</strong> and locked for standard editing. Only an Admin can modify or reopen it.
          </div>
        </div>
      )}

      <div className="f03-tabs" role="tablist">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`f03-tab-btn ${section === s.id ? 'active' : ''}`}
            onClick={() => setSection(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === 'company' && (
        <>
          <F03CompanyForm
            data={app.companyDetails}
            staffList={staffList}
            errors={errors}
            locked={locked}
            duplicateApp={duplicateApp}
            createdDateDisplay={formatDateTime(app.createdAt)}
            onChange={(f, v) => updateGroup('companyDetails', f, v)}
            onOpenDuplicate={(existingId) => navigate(`/f03/applications/${existingId}`)}
          />
          <F03ProposedNamesForm
            data={app.proposedNames}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('proposedNames', f, v)}
          />
        </>
      )}

      {section === 'prior' && (
        <>
          <F03PriorApprovalForm
            data={app.priorApproval}
            proposedNames={app.proposedNames}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('priorApproval', f, v)}
          />
          <F03SpecialResolutionForm
            data={app.specialResolution}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('specialResolution', f, v)}
          />
        </>
      )}

      {section === 'directors' && (
        <F03DirectorManager
          directors={app.directors}
          errors={errors}
          locked={locked}
          onAdd={addDirector}
          onRemove={removeDirector}
          onChange={changeDirector}
        />
      )}

      {section === 'roc' && (
        <>
          <F03RocSubmissionForm
            data={app.rocSubmission}
            staffList={staffList}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('rocSubmission', f, v)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            {!locked && docId && (
              <button
                type="button"
                className="f03-btn f03-btn-emerald"
                onClick={() =>
                  handleSave({
                    actionType: HISTORY_ACTIONS.ROC_RECORDED,
                    description: 'Updated ROC submission / payment record.',
                  })
                }
              >
                <Save size={14} /> Save ROC &amp; Payment Update
              </button>
            )}
          </div>
          <F03PaymentForm
            data={app.paymentDetails}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('paymentDetails', f, v)}
          />
        </>
      )}

      {section === 'approval' && (
        <>
          <F03WorkflowStatus
            app={app}
            userRole={role}
            onSelectTransition={handleTransitionRequest}
          />
          <F03ApprovalForm
            data={app.approvalDetails}
            errors={errors}
            locked={locked}
            onChange={(f, v) => updateGroup('approvalDetails', f, v)}
          />
        </>
      )}

      {section === 'docs' && (
        <F03DocumentManager
          applicationId={docId}
          docs={docs}
          directors={app.directors}
          locked={locked}
          canRemove={role === ROLES.ADMIN || app.currentStatus === 'Draft'}
          onUpload={handleUploadDoc}
          onReplace={handleReplaceDoc}
          onRemove={handleRemoveDoc}
          onSaveDraftFirst={() => handleSave()}
        />
      )}

      {section === 'remarks' && (
        <>
          <F03Remarks
            remarks={remarks}
            onAddRemark={handleAddRemark}
            disabled={false}
          />
          <F03History history={history} />
        </>
      )}

      <ConfirmModal
        open={Boolean(transitionTarget)}
        title={`Change Status to "${transitionTarget}"`}
        message={`Confirm moving "${app.companyDetails?.companyName || app.applicationId}" from "${app.currentStatus}" to "${transitionTarget}".`}
        confirmLabel="Confirm Status Change"
        variant={
          transitionTarget === 'Rejected' || transitionTarget === 'Resubmission Required'
            ? 'danger'
            : transitionTarget === 'Approved' || transitionTarget === 'Completed'
            ? 'emerald'
            : 'gold'
        }
        requireText={transitionTarget === 'Rejected' || transitionTarget === 'Resubmission Required'}
        showTextInput={true}
        textLabel={
          transitionTarget === 'Rejected'
            ? 'Rejection Reason'
            : transitionTarget === 'Resubmission Required'
            ? 'Correction / Resubmission Note'
            : 'Workflow Remark (Optional)'
        }
        textValue={transitionRemark}
        onTextChange={setTransitionRemark}
        busy={transitionBusy}
        onCancel={() => { setTransitionTarget(''); setTransitionRemark(''); }}
        onConfirm={confirmTransition}
      />

      <Toast toast={toast} onClear={() => setToast(null)} />
    </div>
  );
}
