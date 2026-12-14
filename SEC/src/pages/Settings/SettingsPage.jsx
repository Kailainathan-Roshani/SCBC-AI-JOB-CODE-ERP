import { useState, useEffect } from 'react';
import { Save, Database, HardDrive, Settings as SettingsIcon } from 'lucide-react';
import { isFirebaseConfigured, isStorageConfigured } from '../../firebase/firebase';
import { useSystemSettings, DEFAULT_SETTINGS } from '../../context/SettingsContext';
import { DOCUMENT_CATEGORIES } from '../../services/documentService';
import { FirebaseNotice } from '../../components/common/FirebaseNotice';

export function SettingsPage() {
  const { settings, saveSettings, showFlash } = useSystemSettings();
  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm((prev) => ({ ...prev, ...settings }));
  }, [settings]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      showFlash('success', 'System settings saved to Firestore.');
    } catch (err) {
      showFlash('error', err?.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const update = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((p) => ({ ...p, [field]: val }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Configure company details, date &amp; currency preferences, notifications, and document rules.</p>
        </div>
        <button type="submit" form="settings-form" className="btn btn-gold" disabled={saving}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <FirebaseNotice />

      {/* System Information Cards */}
      <div className="grid g2" style={{ marginBottom: '1.25rem' }}>
        <div className="glass">
          <div className="row" style={{ marginBottom: '0.65rem' }}>
            <Database size={18} className="emerald-text" />
            <h3 style={{ margin: 0 }}>Cloud Firestore Status</h3>
          </div>
          <div className={`notice ${isFirebaseConfigured ? 'ok' : ''}`} style={{ marginBottom: 0 }}>
            {isFirebaseConfigured
              ? 'Connected to Cloud Firestore via Firebase Modular SDK (real-time sync active).'
              : 'Firebase environment keys missing in .env.'}
          </div>
        </div>

        <div className="glass">
          <div className="row" style={{ marginBottom: '0.65rem' }}>
            <HardDrive size={18} className="cyan-text" />
            <h3 style={{ margin: 0 }}>Firebase Storage Status</h3>
          </div>
          <div className={`notice ${isStorageConfigured ? 'ok' : ''}`} style={{ marginBottom: 0 }}>
            {isStorageConfigured
              ? 'Firebase Storage bucket initialized for document uploads and previews.'
              : 'VITE_FIREBASE_STORAGE_BUCKET missing in .env.'}
          </div>
        </div>
      </div>

      <form id="settings-form" onSubmit={handleSubmit} className="grid g2">
        {/* Company Information */}
        <div className="glass">
          <h3 style={{ marginBottom: '1rem' }}>Company Information</h3>
          <div className="field">
            <label>Organization / Workspace Name</label>
            <input type="text" value={form.organizationName} onChange={update('organizationName')} />
          </div>
          <div className="field">
            <label>Registration Code</label>
            <input type="text" value={form.registrationCode} onChange={update('registrationCode')} />
          </div>
          <div className="field">
            <label>Contact Email</label>
            <input type="email" value={form.contactEmail} onChange={update('contactEmail')} />
          </div>
          <div className="field">
            <label>Contact Phone</label>
            <input type="tel" value={form.contactPhone} onChange={update('contactPhone')} />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Office Address</label>
            <textarea rows={2} value={form.address} onChange={update('address')} />
          </div>
        </div>

        {/* General, Date Format & Currency Settings */}
        <div className="glass">
          <div className="row" style={{ marginBottom: '1rem' }}>
            <SettingsIcon size={18} className="gold-text" />
            <h3 style={{ margin: 0 }}>General, Date &amp; Currency Settings</h3>
          </div>
          <div className="field">
            <label>System Title</label>
            <input type="text" value={form.systemName} onChange={update('systemName')} />
          </div>
          <div className="field">
            <label>Date Format</label>
            <select value={form.dateFormat} onChange={update('dateFormat')}>
              <option value="DD MMM YYYY">DD MMM YYYY (e.g. Dec 14, 2026)</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            </select>
          </div>
          <div className="field">
            <label>Currency Setting</label>
            <select value={form.currency} onChange={update('currency')}>
              <option value="USD">USD ($)</option>
              <option value="LKR">LKR (Rs.)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="SGD">SGD (S$)</option>
            </select>
          </div>
          <div className="field">
            <label>Default Table Page Size</label>
            <select value={form.defaultPageSize} onChange={update('defaultPageSize')}>
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Timezone</label>
            <input type="text" value={form.timezone} onChange={update('timezone')} />
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="glass">
          <h3 style={{ marginBottom: '1rem' }}>Notification Preferences</h3>
          <div className="field">
            <label>Upcoming Meeting Reminder Window (Days)</label>
            <input
              type="number"
              min="1"
              max="60"
              value={form.upcomingMeetingReminderDays}
              onChange={update('upcomingMeetingReminderDays')}
            />
          </div>
          <label className="check" style={{ marginBottom: '0.75rem' }}>
            <input
              type="checkbox"
              checked={Boolean(form.enableDeadlineAlerts)}
              onChange={update('enableDeadlineAlerts')}
            />
            <span>Enable appointment expiry &amp; deadline notifications</span>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(form.enableOverdueAlerts)}
              onChange={update('enableOverdueAlerts')}
            />
            <span>Enable overdue action item notifications</span>
          </label>
        </div>

        {/* Document Settings */}
        <div className="glass">
          <h3 style={{ marginBottom: '1rem' }}>Document Settings</h3>
          <div className="field">
            <label>Maximum Upload File Size (MB)</label>
            <input
              type="number"
              min="1"
              max="50"
              value={form.maxUploadMb}
              onChange={update('maxUploadMb')}
            />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Default Document Category</label>
            <select value={form.defaultDocumentCategory} onChange={update('defaultDocumentCategory')}>
              {DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </form>
    </div>
  );
}
