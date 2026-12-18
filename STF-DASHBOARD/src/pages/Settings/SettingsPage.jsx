import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Save, ShieldCheck, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CALENDAR_YEAR_QUARTER_MAPPING,
  DEFAULT_QUARTER_MAPPING,
} from '../../utils/dateUtils';
import { BUSINESS_CATEGORIES } from '../../utils/ssclRules';
import { deleteTaxRule, saveAppSettings, saveTaxRule } from '../../services/settingsService';
import StatusBadge from '../../components/StatusBadge';
import { formatLKR } from '../../utils/formatters';

const EMPTY_RULE = {
  ruleName: '',
  ruleType: 'LIABLE_PERCENTAGE',
  applicableCategory: 'OTHER_SERVICES',
  rateOrPercentage: 100,
  quarterlyThreshold: 0,
  annualThreshold: 0,
  effectiveFrom: new Date().toISOString().slice(0, 10),
  effectiveTo: '',
  applicableTaxPeriod: '',
  status: 'Active',
  notes: '',
};

export default function SettingsPage() {
  const { appSettings, taxRules, addFlash } = useApp();
  const [settingsForm, setSettingsForm] = useState(appSettings);
  const [yearsText, setYearsText] = useState((appSettings.assessmentYears || []).join(', '));
  const [exemptText, setExemptText] = useState((appSettings.exemptCategories || []).join('\n'));
  const [savingSettings, setSavingSettings] = useState(false);

  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [ruleForm, setRuleForm] = useState(EMPTY_RULE);
  const [savingRule, setSavingRule] = useState(false);

  useEffect(() => {
    setSettingsForm(appSettings);
    setYearsText((appSettings.assessmentYears || []).join(', '));
    setExemptText((appSettings.exemptCategories || []).join('\n'));
  }, [appSettings]);

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const years = yearsText
        .split(',')
        .map((y) => y.trim())
        .filter(Boolean);
      const exemptCats = exemptText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await saveAppSettings(
        {
          ...settingsForm,
          assessmentYears: years.length ? years : appSettings.assessmentYears,
          exemptCategories: exemptCats,
        },
      );
      addFlash('Settings & Period Rules saved (New Rule Version created).', 'success');
    } catch (err) {
      addFlash(err?.message || 'Unable to save settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  function handleCalendarModeChange(mode) {
    const mapping =
      mode === 'CALENDAR_YEAR_JAN_DEC' ? CALENDAR_YEAR_QUARTER_MAPPING : DEFAULT_QUARTER_MAPPING;
    setSettingsForm((prev) => ({ ...prev, quarterMapping: mapping }));
  }

  function openNewRule(defaultType = 'LIABLE_PERCENTAGE') {
    setEditingRuleId(null);
    setRuleForm({
      ...EMPTY_RULE,
      ruleType: defaultType,
      applicableCategory: defaultType === 'LIABLE_PERCENTAGE' ? 'OTHER_SERVICES' : 'ALL',
      rateOrPercentage: defaultType === 'SSCL_RATE' ? 2.5 : defaultType === 'REGISTRATION_THRESHOLD' ? 0 : 100,
    });
    setShowRuleForm(true);
  }

  function openEditRule(r) {
    setEditingRuleId(r.id);
    setRuleForm({ ...EMPTY_RULE, ...r });
    setShowRuleForm(true);
  }

  async function handleSaveRule(e) {
    e.preventDefault();
    if (!ruleForm.ruleName.trim() || !ruleForm.effectiveFrom) {
      addFlash('Rule Name and Effective From date are required.', 'error');
      return;
    }
    setSavingRule(true);
    try {
      await saveTaxRule(ruleForm, {
        existingId: editingRuleId,
        currentSettings: appSettings,
      });
      addFlash('Tax rule saved. Historical filings retain their original snapshot.', 'success');
      setShowRuleForm(false);
      setEditingRuleId(null);
    } catch (err) {
      addFlash(err?.message || 'Failed to save tax rule.', 'error');
    } finally {
      setSavingRule(false);
    }
  }

  const rateRules = taxRules.filter((r) => r.ruleType === 'SSCL_RATE');
  const thresholdRules = taxRules.filter((r) => r.ruleType === 'REGISTRATION_THRESHOLD');
  const liableRules = taxRules.filter((r) => r.ruleType === 'LIABLE_PERCENTAGE');

  return (
    <div>
      <div className="page-header">
        <div>
          <span className="eyebrow">Statutory Configuration • Rule Version v{appSettings.ruleVersion || 1}</span>
          <h1>Settings & STF Rules</h1>
          <p style={{ marginBottom: 0 }}>
            Configure assessment years, quarter mappings, effective-dated SSCL rates, thresholds,
            liable turnover percentages, exemptions, and upload limits.
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={() => openNewRule('LIABLE_PERCENTAGE')}>
          <Plus size={15} /> Add Effective-Dated Rule
        </button>
      </div>

      <div className="notice info">
        <ShieldCheck size={18} style={{ flex: 'none', marginTop: 2 }} />
        <div>
          <strong>Historical Calculation Protection:</strong> Updating tax rules increments the
          active rule version (currently <strong>v{appSettings.ruleVersion || 1}</strong>).
          Previously saved or filed returns store an immutable calculation snapshot and rule version
          so historical tax liabilities are never silently overwritten.
        </div>
      </div>

      {showRuleForm && (
        <form onSubmit={handleSaveRule} className="glass" style={{ marginBottom: '1.1rem' }}>
          <div className="row between" style={{ marginBottom: '.85rem' }}>
            <h3 style={{ margin: 0 }}>{editingRuleId ? 'Edit SSCL Rule' : 'Add New SSCL Rule'}</h3>
            <button type="button" className="btn btn-sm" onClick={() => setShowRuleForm(false)}>
              <X size={14} /> Cancel
            </button>
          </div>
          <div className="grid g3">
            <div className="field">
              <label>Rule Name *</label>
              <input
                type="text"
                value={ruleForm.ruleName}
                onChange={(e) => setRuleForm({ ...ruleForm, ruleName: e.target.value })}
                placeholder="e.g. Registration Threshold (Jul 2026+)"
              />
            </div>
            <div className="field">
              <label>Rule Section *</label>
              <select
                value={ruleForm.ruleType}
                onChange={(e) => setRuleForm({ ...ruleForm, ruleType: e.target.value })}
              >
                <option value="SSCL_RATE">4. SSCL Rate Rule</option>
                <option value="REGISTRATION_THRESHOLD">5. Registration Threshold Rule</option>
                <option value="LIABLE_PERCENTAGE">8. Liable Turnover Percentage Rule</option>
              </select>
            </div>
            <div className="field">
              <label>Applicable Business Category</label>
              <select
                value={ruleForm.applicableCategory}
                onChange={(e) => setRuleForm({ ...ruleForm, applicableCategory: e.target.value })}
              >
                <option value="ALL">ALL Categories</option>
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            {ruleForm.ruleType === 'REGISTRATION_THRESHOLD' ? (
              <>
                <div className="field">
                  <label>Quarterly Threshold (LKR)</label>
                  <input
                    type="number"
                    value={ruleForm.quarterlyThreshold}
                    onChange={(e) => setRuleForm({ ...ruleForm, quarterlyThreshold: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>4-Quarter Rolling Threshold (LKR)</label>
                  <input
                    type="number"
                    value={ruleForm.annualThreshold}
                    onChange={(e) => setRuleForm({ ...ruleForm, annualThreshold: e.target.value })}
                  />
                </div>
              </>
            ) : (
              <div className="field">
                <label>Rate / Percentage (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={ruleForm.rateOrPercentage}
                  onChange={(e) => setRuleForm({ ...ruleForm, rateOrPercentage: e.target.value })}
                />
              </div>
            )}

            <div className="field">
              <label>Effective From *</label>
              <input
                type="date"
                value={ruleForm.effectiveFrom}
                onChange={(e) => setRuleForm({ ...ruleForm, effectiveFrom: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Effective To (blank = ongoing)</label>
              <input
                type="date"
                value={ruleForm.effectiveTo}
                onChange={(e) => setRuleForm({ ...ruleForm, effectiveTo: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Applicable Tax Period Label</label>
              <input
                type="text"
                value={ruleForm.applicableTaxPeriod}
                onChange={(e) => setRuleForm({ ...ruleForm, applicableTaxPeriod: e.target.value })}
                placeholder="e.g. From 01 Jul 2026 onwards"
              />
            </div>
            <div className="field">
              <label>Status</label>
              <select
                value={ruleForm.status}
                onChange={(e) => setRuleForm({ ...ruleForm, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>Statutory Notes</label>
            <input
              type="text"
              value={ruleForm.notes || ''}
              onChange={(e) => setRuleForm({ ...ruleForm, notes: e.target.value })}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-gold" disabled={savingRule}>
              <Save size={15} /> {savingRule ? 'Saving...' : 'Save Tax Rule'}
            </button>
          </div>
        </form>
      )}

      {/* Sections 1, 2, 3, 7, 9, 10 */}
      <form onSubmit={handleSaveSettings} className="glass" style={{ marginBottom: '1.1rem' }}>
        <div className="grid g2">
          <div>
            <h3>1. General Settings</h3>
            <div className="field">
              <label>System Title</label>
              <input
                type="text"
                value={settingsForm.systemTitle}
                onChange={(e) => setSettingsForm({ ...settingsForm, systemTitle: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Division Name</label>
              <input
                type="text"
                value={settingsForm.divisionName}
                onChange={(e) => setSettingsForm({ ...settingsForm, divisionName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>TIN Regex Pattern</label>
              <input
                type="text"
                value={settingsForm.tinPattern}
                onChange={(e) => setSettingsForm({ ...settingsForm, tinPattern: e.target.value })}
              />
            </div>
          </div>

          <div>
            <h3>2 & 3. Financial Year & Quarterly Period Settings</h3>
            <div className="field">
              <label>Supported Assessment Years (comma separated)</label>
              <input
                type="text"
                value={yearsText}
                onChange={(e) => setYearsText(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Quarter Calendar Mapping</label>
              <select
                value={settingsForm.quarterMapping?.calendarMode || 'TAX_YEAR_APRIL_MARCH'}
                onChange={(e) => handleCalendarModeChange(e.target.value)}
              >
                <option value="TAX_YEAR_APRIL_MARCH">
                  Sri Lankan Tax Year (Apr–Mar): Q1 Apr–Jun, Q2 Jul–Sep, Q3 Oct–Dec, Q4 Jan–Mar
                </option>
                <option value="CALENDAR_YEAR_JAN_DEC">
                  Calendar Year (Jan–Dec): Q1 Jan–Mar, Q2 Apr–Jun, Q3 Jul–Sep, Q4 Oct–Dec
                </option>
              </select>
            </div>
            <div className="grid g2" style={{ gap: '.5rem' }}>
              {Object.entries(settingsForm.quarterMapping?.quarters || {}).map(([qKey, qVal]) => (
                <div
                  key={qKey}
                  style={{ padding: '.45rem .65rem', borderRadius: 10, border: '1px solid var(--line)', fontSize: '.82rem' }}
                >
                  <strong>{qKey}:</strong> {qVal.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid g3" style={{ marginTop: '1rem' }}>
          <div>
            <h3>7. Exemption Settings</h3>
            <div className="field">
              <label>Configured Exempt Turnover Categories (one per line)</label>
              <textarea
                rows={4}
                value={exemptText}
                onChange={(e) => setExemptText(e.target.value)}
              />
            </div>
          </div>

          <div>
            <h3>9. Document Upload Settings</h3>
            <div className="field">
              <label>Max File Size (MB)</label>
              <input
                type="number"
                min="1"
                max="25"
                value={settingsForm.maxUploadSizeMB}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, maxUploadSizeMB: Number(e.target.value) })
                }
              />
            </div>
            <div className="field">
              <label>Allowed Extensions</label>
              <input
                type="text"
                readOnly
                value={(settingsForm.allowedFileExtensions || []).join(', ').toUpperCase()}
              />
            </div>
          </div>

          <div>
            <h3>10. Filing Status Settings</h3>
            <div className="row" style={{ gap: '.4rem', marginTop: '.5rem' }}>
              {(settingsForm.filingStatuses || []).map((st) => (
                <StatusBadge key={st} status={st} />
              ))}
            </div>
            <p style={{ fontSize: '.82rem', marginTop: '.75rem' }}>
              Workflow enforces Draft → Pending Documents → Filed → Paid without auto-marking Filed
              returns as Paid.
            </p>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-gold" disabled={savingSettings}>
            <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Configuration Settings'}
          </button>
        </div>
      </form>

      {/* Sections 4, 5, 6, 8 */}
      <div className="grid g1" style={{ gap: '1.1rem' }}>
        <div className="glass">
          <div className="row between" style={{ marginBottom: '.7rem' }}>
            <h3 style={{ margin: 0 }}>4. SSCL Rate Settings & 5. Registration Threshold Settings</h3>
            <div className="row">
              <button type="button" className="btn btn-sm" onClick={() => openNewRule('SSCL_RATE')}>
                + Rate Rule
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => openNewRule('REGISTRATION_THRESHOLD')}
              >
                + Threshold Rule
              </button>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Category</th>
                  <th>Rate / Threshold</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Tax Period</th>
                  <th>Status</th>
                  <th>Last Updated By</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {[...rateRules, ...thresholdRules].map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.ruleName}</strong>
                    </td>
                    <td>{r.applicableCategory}</td>
                    <td>
                      {r.ruleType === 'REGISTRATION_THRESHOLD'
                        ? `${formatLKR(r.quarterlyThreshold)} / qtr (${formatLKR(r.annualThreshold)} / 4 qtrs)`
                        : `${r.rateOrPercentage}%`}
                    </td>
                    <td className="mono">{r.effectiveFrom}</td>
                    <td className="mono">{r.effectiveTo || 'Ongoing'}</td>
                    <td>{r.applicableTaxPeriod}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{r.lastUpdatedBy}</td>
                    <td>
                      <div className="td-actions">
                        <button type="button" className="btn btn-sm" onClick={() => openEditRule(r)}>
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => deleteTaxRule(r)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass">
          <div className="row between" style={{ marginBottom: '.7rem' }}>
            <h3 style={{ margin: 0 }}>
              6. Business Category Settings & 8. Liable Turnover Percentage Settings
            </h3>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => openNewRule('LIABLE_PERCENTAGE')}
            >
              + Category Percentage Rule
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rule Name</th>
                  <th>Business Category</th>
                  <th>Liable %</th>
                  <th>Effective From</th>
                  <th>Effective To</th>
                  <th>Status</th>
                  <th>Last Updated By</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {liableRules.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.ruleName}</strong>
                    </td>
                    <td className="mono">{r.applicableCategory}</td>
                    <td>
                      <strong style={{ color: 'var(--gold)' }}>{r.rateOrPercentage}%</strong>
                    </td>
                    <td className="mono">{r.effectiveFrom}</td>
                    <td className="mono">{r.effectiveTo || 'Ongoing'}</td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{r.lastUpdatedBy}</td>
                    <td>
                      <div className="td-actions">
                        <button type="button" className="btn btn-sm" onClick={() => openEditRule(r)}>
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          onClick={() => deleteTaxRule(r)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
