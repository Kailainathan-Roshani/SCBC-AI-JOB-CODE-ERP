import { useEffect, useState } from 'react';
import { BookOpenCheck, Save, ShieldCheck } from 'lucide-react';
import { IRD_STATUTORY_TEMPLATES, ITFP_DEFAULT_CONFIG } from '../config/itfpConfig.js';
import { ASSESSMENT_YEARS } from '../constants/itfpConstants.js';
import { useITFPUser } from '../context/ITFPUserContext.jsx';
import {
  getSystemSettings,
  getTaxRules,
  listAuditLogs,
  listTaxRules,
  saveSystemSettings,
  saveTaxRules,
} from '../services/firestoreService.js';
import { formatDateTime } from '../utils/formatters.js';

export default function Settings() {
  const { uid, name, role } = useITFPUser();
  const actor = { uid, name, role };

  const [tab, setTab] = useState('rules'); // 'rules' | 'system' | 'audit'
  const [year, setYear] = useState(ASSESSMENT_YEARS[ASSESSMENT_YEARS.length - 1]);
  const [existingRules, setExistingRules] = useState([]);
  const [ruleJson, setRuleJson] = useState('');
  const [sysSettings, setSysSettings] = useState({
    t10Mandatory: ITFP_DEFAULT_CONFIG.t10Mandatory,
    maxFileSize: ITFP_DEFAULT_CONFIG.maxFileSizeBytes,
    tinPattern: ITFP_DEFAULT_CONFIG.tinPattern,
    filingDeadlineText: '',
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadRulesForYear = async (targetYear) => {
    setErr('');
    setMsg('');
    const saved = await getTaxRules(targetYear);
    const fallback = IRD_STATUTORY_TEMPLATES[targetYear] || {
      assessmentYear: targetYear,
      personalRelief: 0,
      slabs: [],
      allowEmployeeEPFDeduction: false,
      maxOtherDeductions: null,
      conditions: '',
      sourceUrl: '',
      verifiedDate: '',
      verified: false,
    };
    setRuleJson(JSON.stringify(saved || fallback, null, 2));
  };

  useEffect(() => {
    listTaxRules().then(setExistingRules).catch(() => {});
    getSystemSettings().then(setSysSettings).catch(() => {});
    loadRulesForYear(year);
  }, []);

  useEffect(() => {
    if (tab === 'audit') {
      listAuditLogs(100).then(setAuditLogs).catch(() => {});
    }
  }, [tab]);

  const loadTemplate = () => {
    const tpl = IRD_STATUTORY_TEMPLATES[year];
    if (!tpl) {
      setErr(`No IRD template defined for ${year}.`);
      return;
    }
    setRuleJson(JSON.stringify(tpl, null, 2));
    setMsg(`Loaded IRD statutory reference for AY ${year}. Review carefully and set "verified": true before saving.`);
  };

  const handleSaveRules = async () => {
    setErr('');
    setMsg('');
    try {
      const parsed = JSON.parse(ruleJson);
      if (!Array.isArray(parsed.slabs)) {
        setErr('Tax rules JSON must include a "slabs" array.');
        return;
      }
      await saveTaxRules(year, parsed, actor);
      setExistingRules(await listTaxRules());
      setMsg(`Saved tax rules for AY ${year} (verified: ${Boolean(parsed.verified)}).`);
    } catch (e) {
      setErr(e?.message || 'Invalid JSON or failed to save tax rules.');
    }
  };

  const handleSaveSystem = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const cappedBytes = Math.min(5 * 1024 * 1024, Math.max(256 * 1024, Number(sysSettings.maxFileSize) || ITFP_DEFAULT_CONFIG.maxFileSizeBytes));
      await saveSystemSettings({ ...sysSettings, maxFileSize: cappedBytes }, actor);
      setMsg('System settings saved.');
    } catch (e2) {
      setErr(e2?.message || 'Could not save system settings.');
    }
  };

  return (
    <div>
      <div className="itfp-page-head">
        <div>
          <h2>ITFP Admin Settings & Tax Rules</h2>
          <p>Configure Assessment Year IRD tax slabs, document validation, and inspect audit trails</p>
        </div>
      </div>

      <div className="itfp-steps">
        <button type="button" className={`itfp-step-btn ${tab === 'rules' ? 'active' : ''}`} onClick={() => setTab('rules')}>
          Assessment Year Tax Rules
        </button>
        <button type="button" className={`itfp-step-btn ${tab === 'system' ? 'active' : ''}`} onClick={() => setTab('system')}>
          System & Validation Settings
        </button>
        <button type="button" className={`itfp-step-btn ${tab === 'audit' ? 'active' : ''}`} onClick={() => setTab('audit')}>
          Audit Logs
        </button>
      </div>

      {msg && <div className="itfp-alert itfp-alert-ok">{msg}</div>}
      {err && <div className="itfp-alert itfp-alert-err">{err}</div>}

      {tab === 'rules' && (
        <div className="itfp-card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginBottom: 14 }}>
            <select
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                loadRulesForYear(e.target.value);
              }}
              style={{ width: 'auto', minWidth: 160 }}
            >
              {ASSESSMENT_YEARS.map((y) => <option key={y} value={y}>AY {y}</option>)}
            </select>
            <button type="button" className="itfp-btn" onClick={loadTemplate}>
              <BookOpenCheck size={14} /> Load IRD Statutory Reference
            </button>
            <button type="button" className="itfp-btn itfp-btn-gold" onClick={handleSaveRules}>
              <Save size={14} /> Save AY {year} Rules
            </button>
          </div>

          <div className="itfp-field" style={{ marginBottom: 12 }}>
            <label>Tax Rules JSON Configuration (verify against official IRD notices before setting &quot;verified&quot;: true)</label>
            <textarea
              rows={18}
              value={ruleJson}
              onChange={(e) => setRuleJson(e.target.value)}
              style={{ fontFamily: 'monospace', fontSize: 12 }}
            />
          </div>

          <div style={{ fontSize: 12, color: '#94A3B8' }}>
            Saved Firestore Rules Docs:{' '}
            {existingRules.length
              ? existingRules.map((r) => `${r.assessmentYear || r.id} (${r.verified ? 'Verified' : 'Unverified'})`).join(' · ')
              : 'None saved yet'}
          </div>
        </div>
      )}

      {tab === 'system' && (
        <form className="itfp-card" onSubmit={handleSaveSystem}>
          <div className="itfp-form-grid">
            <div className="itfp-field">
              <label>T10 Certificate Mandatory for Completion</label>
              <select
                value={String(sysSettings.t10Mandatory)}
                onChange={(e) => setSysSettings({ ...sysSettings, t10Mandatory: e.target.value === 'true' })}
              >
                <option value="true">Yes — Mandatory (Recommended)</option>
                <option value="false">No — Optional</option>
              </select>
            </div>

            <div className="itfp-field">
              <label>Max Document Upload Size (MB, max 5 MB per Storage rules)</label>
              <input
                type="number"
                min="1"
                max="5"
                step="0.5"
                value={(Number(sysSettings.maxFileSize || 5 * 1024 * 1024) / (1024 * 1024)).toFixed(1)}
                onChange={(e) =>
                  setSysSettings({
                    ...sysSettings,
                    maxFileSize: Math.round(Number(e.target.value || 5) * 1024 * 1024),
                  })
                }
              />
            </div>

            <div className="itfp-field">
              <label>TIN Validation Regex</label>
              <input
                value={sysSettings.tinPattern}
                onChange={(e) => setSysSettings({ ...sysSettings, tinPattern: e.target.value })}
              />
            </div>

            <div className="itfp-field">
              <label>Configured Filing Deadline Banner (Optional)</label>
              <input
                value={sysSettings.filingDeadlineText || ''}
                onChange={(e) => setSysSettings({ ...sysSettings, filingDeadlineText: e.target.value })}
                placeholder="e.g., AY 2025/2026 Return Due: 30 Nov 2026"
              />
            </div>
          </div>

          <div style={{ marginTop: 14 }}>
            <button type="submit" className="itfp-btn itfp-btn-gold">
              <ShieldCheck size={14} /> Save System Settings
            </button>
          </div>
        </form>
      )}

      {tab === 'audit' && (
        <div className="itfp-card">
          <div className="itfp-table-wrap">
            <table className="itfp-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>TIN / AY</th>
                  <th>Filing ID / Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{formatDateTime(log.createdAt)}</td>
                    <td><span className="itfp-badge itfp-badge-progress">{log.action}</span></td>
                    <td>{log.actor?.name || '—'} ({log.actor?.role || '—'})</td>
                    <td>{log.tin || '—'} {log.assessmentYear ? `· ${log.assessmentYear}` : ''}</td>
                    <td>{log.filingId || log.reason || log.fileName || '—'}</td>
                  </tr>
                ))}
                {!auditLogs.length && (
                  <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94A3B8', padding: 16 }}>No audit logs recorded yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
