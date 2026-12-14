import { useState, useEffect } from 'react';
import {
  Building2,
  Sliders,
  ListChecks,
  BellRing,
  Shield,
  Save,
  Plus,
  Trash2,
  Upload,
  Database,
} from 'lucide-react';
import { STORAGE_PATHS } from '../../services/firebase/collections';
import { upsertSettingsDoc } from '../../services/firebase/firestoreHelpers';
import { uploadFileToStorage } from '../../services/firebase/storageHelpers';
import { getFirebaseStatus } from '../../firebase';
import { useApp } from '../../context/AppContext';
import PageHeader from '../../components/common/PageHeader';
import { InputField, SelectField, TextareaField } from '../../components/forms/FormField';

const CURRENCIES = ['USD', 'EUR', 'GBP', 'LKR', 'SGD', 'AED', 'AUD', 'CAD'];
const DATE_FORMATS = ['DD MMM YYYY', 'YYYY-MM-DD', 'MM/DD/YYYY'];
const ROLES = ['Admin', 'Manager', 'Staff', 'Verification Officer', 'Finance Officer'];
const PERM_OPTIONS = [
  'Customers: Manage',
  'Applications: Create & Edit',
  'Guarantors: Manage',
  'Documents: Upload & Delete',
  'Applications: Verify & Approve',
  'Guarantees: Issue & Lifecycle',
  'Payments: Record & Receipts',
  'Employees: Manage',
  'Users & Roles: Administer',
  'Reports: Export PDF/CSV',
  'Settings: Configure',
];

export default function SettingsPage() {
  const {
    addToast,
    activeOperator,
    companySettings,
    systemSettings,
    guaranteeTypes,
    notificationSettings,
    permissionsConfig,
  } = useApp();

  const [activeTab, setActiveTab] = useState('company');
  const [companyForm, setCompanyForm] = useState(companySettings);
  const [systemForm, setSystemForm] = useState(systemSettings);
  const [typesList, setTypesList] = useState(guaranteeTypes);
  const [newTypeInput, setNewTypeInput] = useState('');
  const [notifForm, setNotifForm] = useState(notificationSettings);
  const [permRole, setPermRole] = useState('Staff');
  const [permMap, setPermMap] = useState(permissionsConfig || {});
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);

  const actor = activeOperator?.fullName || 'System Admin';
  const firebaseStatus = getFirebaseStatus();

  useEffect(() => setCompanyForm(companySettings), [companySettings]);
  useEffect(() => setSystemForm(systemSettings), [systemSettings]);
  useEffect(() => setTypesList(guaranteeTypes), [guaranteeTypes]);
  useEffect(() => setNotifForm(notificationSettings), [notificationSettings]);
  useEffect(() => setPermMap(permissionsConfig || {}), [permissionsConfig]);

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertSettingsDoc('company', companyForm, actor);
      addToast('Company profile saved to Cloud Firestore.', 'success', 'Settings Saved');
    } catch (err) {
      addToast(err.message || 'Save failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const uploaded = await uploadFileToStorage(file, STORAGE_PATHS.COMPANY_ASSETS, {
        imagesOnly: true,
      });
      const updated = {
        ...companyForm,
        logoUrl: uploaded.downloadUrl,
        logoStoragePath: uploaded.storagePath,
      };
      setCompanyForm(updated);
      await upsertSettingsDoc('company', updated, actor);
      addToast('Company logo uploaded to Firebase Storage.', 'success', 'Logo Updated');
    } catch (err) {
      addToast(err.message || 'Logo upload failed.', 'error', 'Upload Error');
    } finally {
      setLogoUploading(false);
    }
  };

  const handleSaveSystem = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertSettingsDoc(
        'system',
        {
          ...systemForm,
          defaultGuaranteePeriodMonths: Number(systemForm.defaultGuaranteePeriodMonths || 12),
          expiryReminderDays: Number(systemForm.expiryReminderDays || 30),
        },
        actor
      );
      addToast('System configuration & preferences updated.', 'success', 'Settings Saved');
    } catch (err) {
      addToast(err.message || 'Save failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddGuaranteeType = async () => {
    const trimmed = newTypeInput.trim();
    if (!trimmed) return;
    if (typesList.includes(trimmed)) {
      addToast('This guarantee type already exists.', 'warning', 'Duplicate');
      return;
    }
    const next = [...typesList, trimmed];
    setTypesList(next);
    setNewTypeInput('');
    try {
      await upsertSettingsDoc('guaranteeTypes', { items: next }, actor);
      addToast(`Added guarantee type "${trimmed}".`, 'success', 'Guarantee Types Updated');
    } catch (err) {
      addToast(err.message || 'Failed to save guarantee type.', 'error', 'Error');
    }
  };

  const handleRemoveGuaranteeType = async (item) => {
    const next = typesList.filter((t) => t !== item);
    setTypesList(next);
    try {
      await upsertSettingsDoc('guaranteeTypes', { items: next }, actor);
      addToast(`Removed "${item}".`, 'success', 'Guarantee Types Updated');
    } catch (err) {
      addToast(err.message || 'Failed to remove guarantee type.', 'error', 'Error');
    }
  };

  const handleSaveNotifications = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await upsertSettingsDoc('notifications', notifForm, actor);
      addToast('Notification preferences updated.', 'success', 'Settings Saved');
    } catch (err) {
      addToast(err.message || 'Save failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  const toggleRolePermission = (perm) => {
    const current = Array.isArray(permMap[permRole]) ? permMap[permRole] : [];
    const next = current.includes(perm) ? current.filter((p) => p !== perm) : [...current, perm];
    setPermMap((prev) => ({ ...prev, [permRole]: next }));
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      await upsertSettingsDoc('permissions', permMap, actor);
      addToast(`Default permissions saved for ${permRole}.`, 'success', 'Permissions Saved');
    } catch (err) {
      addToast(err.message || 'Save failed.', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ctfg-module reveal">
      <PageHeader
        breadcrumbs={['Administration', 'System Settings']}
        title="System Configuration & Settings"
        subtitle="Configure company branding, logo, guarantee facility types, notification triggers, role permissions, and Firebase status."
      />

      <div className="ctfg-tabs">
        {[
          { key: 'company', label: 'Company & Logo', icon: Building2 },
          { key: 'system', label: 'System & Application Preferences', icon: Sliders },
          { key: 'types', label: 'Guarantee Types', icon: ListChecks },
          { key: 'notifications', label: 'Notification Settings', icon: BellRing },
          { key: 'permissions', label: 'User Permissions', icon: Shield },
          { key: 'firebase', label: 'Firebase Connection', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              className={`ctfg-tab ${activeTab === tab.key ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'company' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <Building2 size={18} color="var(--gold)" />
            <span>Company Information & Corporate Logo</span>
          </h3>
          <form onSubmit={handleSaveCompany}>
            <div className="ctfg-toggle-row" style={{ marginBottom: '1rem', flexWrap: 'wrap' }}>
              <div className="row" style={{ gap: '1rem' }}>
                <div className="card-icon" style={{ width: 64, height: 64, marginBottom: 0, overflow: 'hidden' }}>
                  {companyForm.logoUrl ? (
                    <img
                      src={companyForm.logoUrl}
                      alt="Company Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <Building2 size={26} color="var(--gold)" />
                  )}
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>Company Brand Logo</div>
                  <small>Uploads to Firebase Storage under <code>company-assets/</code></small>
                </div>
              </div>
              <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                <span>{logoUploading ? 'Uploading Logo...' : 'Upload New Logo'}</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg"
                  style={{ display: 'none' }}
                  onChange={handleLogoUpload}
                  disabled={logoUploading}
                />
              </label>
            </div>

            <div className="grid g2">
              <InputField
                label="Company Legal Name"
                required
                value={companyForm.companyName}
                onChange={(val) => setCompanyForm((p) => ({ ...p, companyName: val }))}
              />
              <InputField
                label="Corporate Registration No"
                value={companyForm.registrationNo}
                onChange={(val) => setCompanyForm((p) => ({ ...p, registrationNo: val }))}
              />
              <InputField
                label="Corporate Email"
                type="email"
                value={companyForm.email}
                onChange={(val) => setCompanyForm((p) => ({ ...p, email: val }))}
              />
              <InputField
                label="Corporate Phone"
                value={companyForm.phone}
                onChange={(val) => setCompanyForm((p) => ({ ...p, phone: val }))}
              />
              <InputField
                label="Website"
                value={companyForm.website}
                onChange={(val) => setCompanyForm((p) => ({ ...p, website: val }))}
              />
              <TextareaField
                label="Headquarters Address"
                value={companyForm.address}
                onChange={(val) => setCompanyForm((p) => ({ ...p, address: val }))}
                rows={2}
              />
            </div>

            <div className="ctfg-form-actions">
              <button type="submit" className="btn btn-gold" disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'Saving...' : 'Save Company Profile'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'system' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <Sliders size={18} color="var(--cyan)" />
            <span>System Configuration & Application Preferences</span>
          </h3>
          <form onSubmit={handleSaveSystem}>
            <div className="grid g2">
              <SelectField
                label="Reporting & Operational Currency"
                value={systemForm.currency}
                onChange={(val) => setSystemForm((p) => ({ ...p, currency: val }))}
                options={CURRENCIES}
              />
              <SelectField
                label="Preferred Date Display Format"
                value={systemForm.dateFormat}
                onChange={(val) => setSystemForm((p) => ({ ...p, dateFormat: val }))}
                options={DATE_FORMATS}
              />
              <InputField
                label="Default Guarantee Period (Months)"
                type="number"
                min="1"
                value={systemForm.defaultGuaranteePeriodMonths}
                onChange={(val) => setSystemForm((p) => ({ ...p, defaultGuaranteePeriodMonths: val }))}
              />
              <InputField
                label="Expiry Reminder Lead Time (Days)"
                type="number"
                min="1"
                value={systemForm.expiryReminderDays}
                onChange={(val) => setSystemForm((p) => ({ ...p, expiryReminderDays: val }))}
              />
            </div>

            <div className="ctfg-toggle-row" style={{ marginTop: '0.75rem' }}>
              <div>
                <div style={{ fontWeight: 600 }}>Auto-Generate Corporate Reference Numbers</div>
                <small>Automatically generate CTFG-prefixed IDs for customers, applications, and guarantees.</small>
              </div>
              <button
                type="button"
                className={`ctfg-switch ${systemForm.autoGenerateCodes ? 'on' : ''}`}
                onClick={() => setSystemForm((p) => ({ ...p, autoGenerateCodes: !p.autoGenerateCodes }))}
              >
                <span className="ctfg-switch-knob" />
              </button>
            </div>

            <div className="ctfg-form-actions">
              <button type="submit" className="btn btn-gold" disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'Saving...' : 'Save System Preferences'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'types' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <ListChecks size={18} color="var(--emerald)" />
            <span>Configured Guarantee Facility Types</span>
          </h3>
          <div className="row" style={{ marginBottom: '1rem' }}>
            <input
              type="text"
              className="input"
              style={{ maxWidth: 360 }}
              value={newTypeInput}
              onChange={(e) => setNewTypeInput(e.target.value)}
              placeholder="Enter new guarantee type name..."
            />
            <button type="button" className="btn btn-gold" onClick={handleAddGuaranteeType}>
              <Plus size={16} />
              <span>Add Guarantee Type</span>
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {typesList.map((t) => (
              <div key={t} className="ctfg-toggle-row">
                <span style={{ fontWeight: 600 }}>{t}</span>
                <button
                  type="button"
                  className="ctfg-icon-action bad"
                  title="Remove Type"
                  onClick={() => handleRemoveGuaranteeType(t)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <BellRing size={18} color="var(--gold)" />
            <span>Automated Notification Triggers</span>
          </h3>
          <form onSubmit={handleSaveNotifications} style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {[
              ['onNewApplication', 'New Application Submitted Notifications'],
              ['onApproval', 'Application Approval Notifications'],
              ['onRejection', 'Application Rejection Notifications'],
              ['onPayment', 'Payment Recorded Notifications'],
              ['onExpiryReminder', 'Guarantee Expiry Reminder Notifications'],
              ['onDocumentRequest', 'Additional Document Request Notifications'],
            ].map(([key, label]) => (
              <div key={key} className="ctfg-toggle-row">
                <span style={{ fontWeight: 600 }}>{label}</span>
                <button
                  type="button"
                  className={`ctfg-switch ${notifForm[key] ? 'on' : ''}`}
                  onClick={() => setNotifForm((p) => ({ ...p, [key]: !p[key] }))}
                >
                  <span className="ctfg-switch-knob" />
                </button>
              </div>
            ))}
            <div className="ctfg-form-actions">
              <button type="submit" className="btn btn-gold" disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'Saving...' : 'Save Notification Settings'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'permissions' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <Shield size={18} color="var(--cyan)" />
            <span>Role-Based Permission Templates</span>
          </h3>
          <div style={{ maxWidth: 320, marginBottom: '1rem' }}>
            <SelectField label="Select Role Template" value={permRole} onChange={setPermRole} options={ROLES} />
          </div>
          <div className="grid g3">
            {PERM_OPTIONS.map((perm) => (
              <label key={perm} className="check glass" style={{ padding: '0.6rem 0.8rem', borderRadius: 10 }}>
                <input
                  type="checkbox"
                  checked={(permMap[permRole] || []).includes(perm)}
                  onChange={() => toggleRolePermission(perm)}
                />
                <span style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{perm}</span>
              </label>
            ))}
          </div>
          <div className="ctfg-form-actions">
            <button type="button" className="btn btn-gold" onClick={handleSavePermissions} disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving...' : 'Save Role Permissions'}</span>
            </button>
          </div>
        </div>
      )}

      {activeTab === 'firebase' && (
        <div className="glass">
          <h3 className="row" style={{ marginBottom: '1rem' }}>
            <Database size={18} color="var(--emerald)" />
            <span>Firebase Infrastructure & Security Status</span>
          </h3>
          <div className="ctfg-detail-grid">
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">SDK Configuration</div>
              <div className="ctfg-detail-val">
                {firebaseStatus.isConfigured ? 'Configured via .env Environment Variables' : 'Not Configured'}
              </div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Firebase Project ID</div>
              <div className="ctfg-detail-val mono">{firebaseStatus.projectId || 'Not Set'}</div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Storage Bucket</div>
              <div className="ctfg-detail-val mono">{firebaseStatus.storageBucket || 'Not Set'}</div>
            </div>
            <div className="ctfg-detail-box">
              <div className="ctfg-detail-label">Auth / Init Status</div>
              <div className="ctfg-detail-val" style={{ fontWeight: 400 }}>
                {firebaseStatus.authError || firebaseStatus.initError || 'Ready'}
              </div>
            </div>
            <div className="ctfg-detail-box full">
              <div className="ctfg-detail-label">Deployment Checklist</div>
              <div className="ctfg-detail-val" style={{ fontWeight: 400, lineHeight: 1.7 }}>
                1. Enable <strong>Anonymous Sign-In</strong> in Firebase Console → Authentication → Sign-in method.<br />
                2. Deploy <code>firestore.rules</code>, <code>firestore.indexes.json</code>, and <code>storage.rules</code> to project <code>{firebaseStatus.projectId || 'your-project'}</code>.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
