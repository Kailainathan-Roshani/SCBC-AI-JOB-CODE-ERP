import React, { useEffect, useState } from 'react';
import { useITFA } from '../context/ITFAContext';
import {
  DEFAULT_ASSESSMENT_YEARS,
  PERSONAL_RELIEF_REFERENCE_LKR,
  RULE_VERIFICATION_STATUSES,
  createEmptyTaxRuleForYear,
} from '../utils/constants';
import { saveAppSettings, saveTaxRuleForYear } from '../services/firestoreService';
import StatusBadge from '../components/StatusBadge';

export default function SettingsPage() {
  const {
    settings,
    taxRulesByYear,
    workingAsStaff,
    isFirebaseConfigured,
    isStorageConfigured,
    missingFirebaseEnvVars,
    refreshAll,
    showFlash,
  } = useITFA();

  const [appForm, setAppForm] = useState(settings);
  const [newYearInput, setNewYearInput] = useState('');
  const [savingApp, setSavingApp] = useState(false);

  const years = appForm.assessmentYears?.length
    ? appForm.assessmentYears
    : DEFAULT_ASSESSMENT_YEARS;

  const [ruleYear, setRuleYear] = useState(
    appForm.defaultAssessmentYear || years[0] || '2025/2026'
  );
  const [ruleForm, setRuleForm] = useState(() =>
    createEmptyTaxRuleForYear(ruleYear)
  );
  const [savingRule, setSavingRule] = useState(false);

  useEffect(() => {
    setAppForm(settings);
  }, [settings]);

  useEffect(() => {
    const existing = taxRulesByYear[ruleYear] || createEmptyTaxRuleForYear(ruleYear);
    setRuleForm(JSON.parse(JSON.stringify(existing)));
  }, [ruleYear, taxRulesByYear]);

  const handleAddYear = () => {
    const cleaned = newYearInput.trim();
    if (!/^\d{4}\/\d{4}$/.test(cleaned)) {
      showFlash('Enter Assessment Year in YYYY/YYYY format (e.g. 2026/2027).', 'error');
      return;
    }
    if (years.includes(cleaned)) {
      showFlash(`Assessment Year ${cleaned} already exists.`, 'info');
      return;
    }
    setAppForm((prev) => ({
      ...prev,
      assessmentYears: [...years, cleaned].sort(),
    }));
    setNewYearInput('');
    setRuleYear(cleaned);
  };

  const handleSaveAppSettings = async (e) => {
    e.preventDefault();
    setSavingApp(true);
    try {
      await saveAppSettings(appForm, workingAsStaff);
      await refreshAll();
      showFlash('ITFA application & validation settings saved.', 'success');
    } catch (err) {
      showFlash(err.message || 'Failed to save settings.', 'error');
    } finally {
      setSavingApp(false);
    }
  };

  const addBracket = () => {
    const last = ruleForm.brackets?.[ruleForm.brackets.length - 1];
    const nextMin = last && last.max !== null && last.max !== '' ? Number(last.max) : 0;
    setRuleForm((prev) => ({
      ...prev,
      brackets: [
        ...(prev.brackets || []),
        { label: '', min: nextMin, max: '', rate: 0 },
      ],
    }));
  };

  const updateBracket = (idx, field, value) => {
    setRuleForm((prev) => {
      const next = [...(prev.brackets || [])];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, brackets: next };
    });
  };

  const removeBracket = (idx) => {
    setRuleForm((prev) => ({
      ...prev,
      brackets: (prev.brackets || []).filter((_, i) => i !== idx),
    }));
  };

  const updateRelief = (key, field, value) => {
    setRuleForm((prev) => ({
      ...prev,
      reliefs: {
        ...(prev.reliefs || {}),
        [key]: {
          ...(prev.reliefs?.[key] || {}),
          [field]: value,
        },
      },
    }));
  };

  const updateChecklist = (field, value) => {
    setRuleForm((prev) => ({
      ...prev,
      documentChecklist: {
        ...(prev.documentChecklist || {}),
        [field]: value,
      },
    }));
  };

  const handleSaveTaxRule = async (e) => {
    e.preventDefault();
    if (
      ruleForm.verificationStatus === 'verified' &&
      (!ruleForm.brackets || ruleForm.brackets.length === 0)
    ) {
      showFlash(
        'Add at least one tax bracket before marking rules as Verified.',
        'error'
      );
      return;
    }

    setSavingRule(true);
    try {
      await saveTaxRuleForYear(ruleYear, ruleForm, workingAsStaff);
      await refreshAll();
      showFlash(`ITFA Tax Rules for ${ruleYear} saved.`, 'success');
    } catch (err) {
      showFlash(err.message || 'Failed to save tax rules.', 'error');
    } finally {
      setSavingRule(false);
    }
  };

  return (
    <div>
      <div className="mb-3">
        <div className="eyebrow">ADMINISTRATION</div>
        <h1 className="mb-1">Settings &amp; ITFA Rules</h1>
        <p className="mb-0">
          Manage assessment years, verified tax brackets &amp; reliefs per year, document checklists, validation rules, and Firebase security status.
        </p>
      </div>

      {/* Firebase & Security Status Panel */}
      <div className="glass mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
          <h3 className="mb-0 text-info">Firebase Connectivity &amp; Security Status</h3>
          <StatusBadge
            status={isFirebaseConfigured && isStorageConfigured ? 'verified' : 'incomplete'}
            label={
              isFirebaseConfigured && isStorageConfigured
                ? 'Firebase Configured'
                : 'Firebase Env Needed'
            }
          />
        </div>
        <div className="small">
          {!isFirebaseConfigured ? (
            <div className="notice notice-bad mb-2">
              Missing environment variables in <code>.env</code>:{' '}
              <code>{missingFirebaseEnvVars.join(', ')}</code>.
            </div>
          ) : (
            <p className="mb-2 text-success">
              Firestore and Firebase Storage SDK initialized from environment configuration.
            </p>
          )}
          <div className="muted">
            <strong>Security Limitation Notice:</strong> The manual &ldquo;Working As&rdquo;
            staff selector is for workflow attribution only and is NOT authentication.{' '}
            <code>firestore.rules</code> and <code>storage.rules</code> enforce{' '}
            <code>request.auth.token.itfaStaff == true</code> so the database is never left
            publicly writable; configure Firebase Auth custom claims or a trusted backend proxy
            before production deployment.
          </div>
        </div>
      </div>

      {/* Assessment Year Tax Rules */}
      <form onSubmit={handleSaveTaxRule} className="glass mb-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-3">
          <div>
            <h2 className="mb-1 text-warning">
              Assessment-Year Tax Rules ({ruleYear})
            </h2>
            <p className="mb-0 small">
              Official tax rates are never invented. Enter verified brackets and reliefs per assessment year and set Verification Status explicitly.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2">
            <select
              value={ruleYear}
              onChange={(e) => setRuleYear(e.target.value)}
              style={{ width: 'auto', minWidth: 140 }}
              aria-label="Select Assessment Year for Tax Rules"
            >
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
            <StatusBadge
              status={ruleForm.verificationStatus}
              label={ruleForm.verificationStatus}
            />
          </div>
        </div>

        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <div className="field">
              <label htmlFor="trStatus">Rule Verification Status</label>
              <select
                id="trStatus"
                value={ruleForm.verificationStatus}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, verificationStatus: e.target.value })
                }
              >
                {RULE_VERIFICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-4">
            <div className="field">
              <label htmlFor="trRef">Official Gazette / IRD Reference</label>
              <input
                id="trRef"
                type="text"
                value={ruleForm.verifiedReference || ''}
                onChange={(e) =>
                  setRuleForm({ ...ruleForm, verifiedReference: e.target.value })
                }
                placeholder="e.g. Inland Revenue Act Amendment..."
              />
            </div>
          </div>
          <div className="col-md-5">
            <div className="field">
              <label htmlFor="trNotes">Rule Notes</label>
              <input
                id="trNotes"
                type="text"
                value={ruleForm.notes || ''}
                onChange={(e) => setRuleForm({ ...ruleForm, notes: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Progressive Brackets */}
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h3 className="mb-0 text-info">Tax Brackets &amp; Rates ({ruleYear})</h3>
          <button
            type="button"
            className="btn-itfa btn-cyan btn-sm-itfa"
            onClick={addBracket}
          >
            + Add Bracket
          </button>
        </div>

        <div className="table-wrap mb-4">
          <table className="itfa-table">
            <thead>
              <tr>
                <th>Label (Optional)</th>
                <th>From (LKR)</th>
                <th>To (LKR, blank = unlimited)</th>
                <th>Rate (%)</th>
                <th>Remove</th>
              </tr>
            </thead>
            <tbody>
              {(ruleForm.brackets || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center muted py-3">
                    No tax brackets configured for {ruleYear}. Click &ldquo;+ Add Bracket&rdquo; to enter verified brackets.
                  </td>
                </tr>
              ) : (
                ruleForm.brackets.map((b, idx) => (
                  <tr key={idx}>
                    <td>
                      <input
                        type="text"
                        value={b.label || ''}
                        onChange={(e) => updateBracket(idx, 'label', e.target.value)}
                        placeholder={`Slab ${idx + 1}`}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={b.min}
                        onChange={(e) => updateBracket(idx, 'min', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        value={b.max ?? ''}
                        onChange={(e) => updateBracket(idx, 'max', e.target.value)}
                        placeholder="Unlimited"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={b.rate}
                        onChange={(e) => updateBracket(idx, 'rate', e.target.value)}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn-itfa btn-danger-itfa btn-sm-itfa"
                        onClick={() => removeBracket(idx)}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Reliefs Configuration */}
        <h3 className="mb-2 text-info">
          Personal Relief &amp; Other Reliefs ({ruleYear})
        </h3>
        <p className="small muted mb-3">
          Personal Relief reference value: LKR {PERSONAL_RELIEF_REFERENCE_LKR.toLocaleString('en-LK')}. Enable only the reliefs applicable to {ruleYear}.
        </p>
        <div className="row g-3 mb-4">
          {Object.entries(ruleForm.reliefs || {}).map(([key, cfg]) => (
            <div className="col-md-4" key={key}>
              <div className="glass" style={{ padding: '1rem' }}>
                <label className="check mb-2">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.enabled)}
                    onChange={(e) => updateRelief(key, 'enabled', e.target.checked)}
                  />
                  <strong className="text-light">{cfg.label || key}</strong>
                </label>
                <div className="field mb-0">
                  <label>Max Cap (LKR, 0 = uncapped)</label>
                  <input
                    type="number"
                    min="0"
                    value={cfg.maxCap ?? 0}
                    onChange={(e) => updateRelief(key, 'maxCap', e.target.value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Document Checklist */}
        <h3 className="mb-2 text-info">Document Checklist ({ruleYear})</h3>
        <div className="row g-2 mb-4">
          {[
            ['nicCopyRequired', 'Require NIC Copy for submission'],
            ['t10RequiredWhenSalaryPositive', 'Require T10 when Annual Salary > 0'],
            ['bankCertRequiredWhenInterestPositive', 'Require Bank Interest Certificate when Bank Interest > 0'],
            ['rentAgreementRequiredWhenRentPositive', 'Require Rent Agreement when Rental Income > 0'],
            ['donationReceiptRequiredWhenDonationPositive', 'Require Donation Receipt when Donations > 0'],
            ['insuranceReceiptRequiredWhenInsurancePositive', 'Require Insurance Receipt when Life Insurance > 0'],
          ].map(([field, label]) => (
            <div className="col-md-6" key={field}>
              <label className="check">
                <input
                  type="checkbox"
                  checked={Boolean(ruleForm.documentChecklist?.[field])}
                  onChange={(e) => updateChecklist(field, e.target.checked)}
                />
                <span>{label}</span>
              </label>
            </div>
          ))}
        </div>

        <div className="d-flex justify-content-end">
          <button type="submit" className="btn-itfa btn-gold" disabled={savingRule}>
            {savingRule ? 'Saving...' : `Save ${ruleYear} ITFA Rules`}
          </button>
        </div>
      </form>

      {/* Assessment Years, Validation & App Settings */}
      <form onSubmit={handleSaveAppSettings} className="glass">
        <h2 className="mb-3 text-warning">
          Assessment Years, Validation &amp; Application Settings
        </h2>

        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <div className="field">
              <label>Configured Assessment Years</label>
              <div className="d-flex gap-2 flex-wrap mb-2">
                {years.map((yr) => (
                  <span key={yr} className="badge-itfa gold">
                    {yr}
                  </span>
                ))}
              </div>
              <div className="d-flex gap-2">
                <input
                  type="text"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  placeholder="Add future year e.g. 2026/2027"
                />
                <button
                  type="button"
                  className="btn-itfa btn-cyan"
                  onClick={handleAddYear}
                >
                  Add Year
                </button>
              </div>
            </div>
          </div>

          <div className="col-md-3">
            <div className="field">
              <label htmlFor="asDefaultYear">Default Assessment Year</label>
              <select
                id="asDefaultYear"
                value={appForm.defaultAssessmentYear}
                onChange={(e) =>
                  setAppForm({ ...appForm, defaultAssessmentYear: e.target.value })
                }
              >
                {years.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="col-md-3">
            <div className="field">
              <label htmlFor="asRounding">Tax Rounding Mode</label>
              <select
                id="asRounding"
                value={appForm.roundingMode || 'nearest'}
                onChange={(e) =>
                  setAppForm({ ...appForm, roundingMode: e.target.value })
                }
              >
                <option value="nearest">Nearest LKR</option>
                <option value="floor">Floor (Round Down)</option>
                <option value="none">Exact (2 Decimals)</option>
              </select>
            </div>
          </div>

          <div className="col-md-4">
            <div className="field">
              <label htmlFor="asTinRegex">TIN Validation Regex</label>
              <input
                id="asTinRegex"
                type="text"
                value={appForm.tinPattern || ''}
                onChange={(e) => setAppForm({ ...appForm, tinPattern: e.target.value })}
              />
            </div>
          </div>

          <div className="col-md-4">
            <div className="field">
              <label htmlFor="asVtinRegex">VTIN Validation Regex</label>
              <input
                id="asVtinRegex"
                type="text"
                value={appForm.vtinPattern || ''}
                onChange={(e) => setAppForm({ ...appForm, vtinPattern: e.target.value })}
              />
            </div>
          </div>

          <div className="col-md-4">
            <div className="field">
              <label htmlFor="asMaxUpload">Max Upload Size (MB)</label>
              <input
                id="asMaxUpload"
                type="number"
                min="1"
                max="50"
                value={appForm.maxUploadSizeMB || 10}
                onChange={(e) =>
                  setAppForm({ ...appForm, maxUploadSizeMB: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="col-12">
            <label className="check">
              <input
                type="checkbox"
                checked={appForm.requireVerifiedRulesForSubmission !== false}
                onChange={(e) =>
                  setAppForm({
                    ...appForm,
                    requireVerifiedRulesForSubmission: e.target.checked,
                  })
                }
              />
              <span>Require Verified Assessment-Year Tax Rules before allowing Submit Filing</span>
            </label>
          </div>
        </div>

        <div className="d-flex justify-content-end">
          <button type="submit" className="btn-itfa btn-gold" disabled={savingApp}>
            {savingApp ? 'Saving...' : 'Save Application Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
