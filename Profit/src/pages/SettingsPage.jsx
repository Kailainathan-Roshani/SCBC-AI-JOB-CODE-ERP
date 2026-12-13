import { useEffect, useState } from 'react';
import { CheckCircle2, Database, RotateCcw, Save, Settings } from 'lucide-react';
import FileUploadField from '../components/common/FileUploadField';
import FormField from '../components/common/FormField';
import { CURRENCY_CONFIG } from '../utils/formatters';
import { DEFAULT_SETTINGS } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { firebaseConfig, isFirebaseConfigured } from '../firebase/config';
import { deleteDocument, uploadDocument } from '../services/storageService';
import { confirmAction, showError, showSuccess } from '../utils/alerts';
import { isBlank, validateEmail, validateNonNegativeNumber } from '../utils/validators';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

export default function SettingsPage() {
  const { settings, updateSettings } = useSettings();
  const [formData, setFormData] = useState(settings);
  const [logoFile, setLogoFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (isBlank(formData.companyName)) nextErrors.companyName = 'Company Name is required.';
    if (formData.companyEmail) {
      const emailErr = validateEmail(formData.companyEmail);
      if (emailErr) nextErrors.companyEmail = emailErr;
    }
    const taxErr = validateNonNegativeNumber(formData.defaultTaxRate, 'Default Tax Rate');
    if (taxErr) nextErrors.defaultTaxRate = taxErr;
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      let logoData = {
        logoUrl: formData.logoUrl || '',
        logoPath: formData.logoPath || '',
      };

      if (logoFile) {
        if (formData.logoPath) {
          await deleteDocument(formData.logoPath);
        }
        const uploaded = await uploadDocument('company-branding', logoFile);
        logoData = {
          logoUrl: uploaded.attachmentUrl,
          logoPath: uploaded.attachmentPath,
        };
      }

      const payload = {
        ...formData,
        defaultTaxRate: Number(formData.defaultTaxRate) || 0,
        fiscalStartMonth: Number(formData.fiscalStartMonth) || 1,
        ...logoData,
      };
      await updateSettings(payload);
      setLogoFile(null);
      await showSuccess('Settings Saved', 'Corporate configuration has been persisted in Cloud Firestore.');
    } catch (err) {
      showError('Save Settings Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    const confirmed = await confirmAction(
      'Reset to Default Settings?',
      'This will restore default currency, tax rate, and ID prefix settings.',
      'Reset Defaults'
    );
    if (!confirmed) return;

    setSaving(true);
    try {
      await updateSettings(DEFAULT_SETTINGS);
      setFormData(DEFAULT_SETTINGS);
      setLogoFile(null);
      await showSuccess('Defaults Restored', 'Corporate settings have been reset to defaults.');
    } catch (err) {
      showError('Reset Failed', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <Settings size={20} />
            </div>
            <div>
              <h2 className="card-title">Corporate &amp; Accounting Settings</h2>
              <p className="card-subtitle">
                Configure organization profile, base currency, tax defaults, fiscal year, and document ID prefixes.
              </p>
            </div>
          </div>
        </div>

        <form className="card-body" onSubmit={handleSave} noValidate>
          <div className="form-grid">
            <FormField
              label="Company Name"
              name="companyName"
              value={formData.companyName}
              onChange={handleFieldChange}
              required
              error={errors.companyName}
            />

            <FormField
              label="Registration / Tax ID"
              name="registrationNumber"
              value={formData.registrationNumber}
              onChange={handleFieldChange}
              placeholder="EIN / VAT / Corporate Reg #"
            />

            <FormField
              label="Corporate Email"
              name="companyEmail"
              type="email"
              value={formData.companyEmail}
              onChange={handleFieldChange}
              error={errors.companyEmail}
            />

            <FormField
              label="Corporate Phone"
              name="companyPhone"
              value={formData.companyPhone}
              onChange={handleFieldChange}
              placeholder="+1 (555) 123-4567"
            />

            <FormField
              label="Base Currency"
              name="currency"
              type="select"
              value={formData.currency}
              onChange={handleFieldChange}
              options={Object.keys(CURRENCY_CONFIG)}
            />

            <FormField
              label="Default Tax Rate (%)"
              name="defaultTaxRate"
              type="number"
              min="0"
              step="0.01"
              value={formData.defaultTaxRate}
              onChange={handleFieldChange}
              error={errors.defaultTaxRate}
            />

            <FormField
              label="Fiscal Year Start Month"
              name="fiscalStartMonth"
              type="select"
              value={formData.fiscalStartMonth}
              onChange={handleFieldChange}
              options={MONTHS}
            />

            <FileUploadField
              label="Company Brand Logo (Optional)"
              className="col-span-2"
              file={logoFile}
              existingUrl={formData.logoUrl}
              existingName={formData.logoUrl ? 'Current Company Logo' : ''}
              onFileSelect={setLogoFile}
              onClearExisting={() =>
                setFormData((prev) => ({ ...prev, logoUrl: '', logoPath: '' }))
              }
              accept=".png,.jpg,.jpeg,.webp"
            />

            <FormField
              label="Income ID Prefix"
              name="incomePrefix"
              value={formData.incomePrefix}
              onChange={handleFieldChange}
            />
            <FormField
              label="Expense ID Prefix"
              name="expensePrefix"
              value={formData.expensePrefix}
              onChange={handleFieldChange}
            />
            <FormField
              label="Sales ID Prefix"
              name="salesPrefix"
              value={formData.salesPrefix}
              onChange={handleFieldChange}
            />
            <FormField
              label="Purchase ID Prefix"
              name="purchasePrefix"
              value={formData.purchasePrefix}
              onChange={handleFieldChange}
            />
            <FormField
              label="Invoice Prefix"
              name="invoicePrefix"
              value={formData.invoicePrefix}
              onChange={handleFieldChange}
            />
            <FormField
              label="User ID Prefix"
              name="userPrefix"
              value={formData.userPrefix}
              onChange={handleFieldChange}
            />

            <FormField
              label="Corporate Headquarters Address"
              name="companyAddress"
              type="textarea"
              value={formData.companyAddress}
              onChange={handleFieldChange}
              placeholder="Street address, suite, city, country"
              className="col-span-full"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={17} />
              {saving ? 'Saving Settings...' : 'Save Settings'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={handleResetDefaults}
            >
              <RotateCcw size={16} />
              Reset Defaults
            </button>
          </div>
        </form>
      </section>

      {/* Firebase Diagnostics Card */}
      <section className="glass-card">
        <div className="card-header">
          <div className="card-header-left">
            <div className="card-icon-badge">
              <Database size={20} />
            </div>
            <div>
              <h3 className="card-title">Firebase &amp; Cloud Storage Diagnostics</h3>
              <p className="card-subtitle">
                Live status of your Cloud Firestore and Firebase Storage SDK configuration.
              </p>
            </div>
          </div>

          <span className={`badge ${isFirebaseConfigured ? 'badge-emerald' : 'badge-gold'}`}>
            <CheckCircle2 size={14} />
            {isFirebaseConfigured ? 'Connected' : 'Configuration Required'}
          </span>
        </div>

        <div className="card-body">
          <div className="detail-grid">
            <div className="detail-item">
              <div className="detail-label">Project ID</div>
              <div className="detail-value mono">{firebaseConfig.projectId || 'Not configured (.env)'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Storage Bucket</div>
              <div className="detail-value mono">{firebaseConfig.storageBucket || 'Not configured (.env)'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Auth Domain</div>
              <div className="detail-value mono">{firebaseConfig.authDomain || 'Not configured (.env)'}</div>
            </div>
            <div className="detail-item">
              <div className="detail-label">Firestore Collections</div>
              <div className="detail-value mono">
                incomes, expenses, sales, purchases, users, settings
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
