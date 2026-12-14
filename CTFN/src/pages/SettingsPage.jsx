import { useEffect, useState } from 'react';
import { Cloud, Loader2, RotateCcw, Save, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';
import { FORM_OPTIONS, UPLOAD_POLICY } from '../config/formSchema';
import { getFirebaseServices } from '../firebase/firebaseConfig';
import { getCloudinaryConfig } from '../services/cloudinaryService';
import { retrieveCtfnSettings, saveCtfnSettings } from '../services/firestoreService';
import '../styles/buttons.css';
import '../styles/formSections.css';

const DEFAULT_SETTINGS = {
  portalTitle: 'CTFN – No Operation Company Management System',
  defaultDeclarationStatement: FORM_OPTIONS.declarationStatement,
  schemaNotice: FORM_OPTIONS.schemaNotice,
  autoSaveEnabled: true,
};

export function SettingsPage({ firebaseConfigured, onNotify, onSettingsUpdated }) {
  const firebaseInfo = getFirebaseServices();
  const cloudinaryInfo = getCloudinaryConfig();
  const [formValues, setFormValues] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(Boolean(firebaseConfigured));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!firebaseConfigured) {
      return undefined;
    }
    let cancelled = false;
    retrieveCtfnSettings()
      .then((stored) => {
        if (cancelled || !stored) return;
        setFormValues({
          portalTitle: stored.portalTitle || DEFAULT_SETTINGS.portalTitle,
          defaultDeclarationStatement:
            stored.defaultDeclarationStatement || DEFAULT_SETTINGS.defaultDeclarationStatement,
          schemaNotice: stored.schemaNotice || DEFAULT_SETTINGS.schemaNotice,
          autoSaveEnabled:
            typeof stored.autoSaveEnabled === 'boolean'
              ? stored.autoSaveEnabled
              : DEFAULT_SETTINGS.autoSaveEnabled,
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [firebaseConfigured]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCtfnSettings(formValues);
      if (onSettingsUpdated) onSettingsUpdated(formValues);
      onNotify(
        'success',
        'Settings Saved',
        'CTFN portal configuration updated in Cloud Firestore.'
      );
    } catch (err) {
      onNotify('error', 'Failed to Save Settings', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setFormValues(DEFAULT_SETTINGS);
    if (onNotify) {
      onNotify('info', 'Defaults Restored', 'Review and click Save Settings to persist defaults.');
    }
  };

  return (
    <div className="stack reveal">
      <section className="glass" aria-label="CTFN System Settings">
        <div className="section-head-bar">
          <span className="eyebrow">SYSTEM CONFIGURATION</span>
          <h2 style={{ marginTop: '.2rem' }}>Portal &amp; Filing Settings</h2>
          <p style={{ marginBottom: 0 }}>
            Inspect active Cloud Firestore &amp; Cloudinary integrations and configure default CTFN
            declaration &amp; schema wording.
          </p>
        </div>

        {/* Connected Infrastructure Summary */}
        <div className="grid g2" style={{ marginBottom: '1.4rem' }}>
          <div className="subcard">
            <div className="subcard-title" style={{ marginBottom: '.7rem' }}>
              <Cloud size={17} color="#22D3EE" />
              <span>Firebase &amp; Cloud Firestore</span>
            </div>
            <dl className="review-dl">
              <div>
                <dt className="review-dt">Connection Status</dt>
                <dd className="review-dd">
                  <span className={`badge ${firebaseConfigured ? 'ok' : 'bad'}`}>
                    {firebaseConfigured ? 'Connected' : 'Not Configured'}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="review-dt">Project ID</dt>
                <dd className="review-dd ctfn-mono">{firebaseInfo.projectId || '—'}</dd>
              </div>
              <div className="field-full">
                <dt className="review-dt">Primary Collection</dt>
                <dd className="review-dd ctfn-mono">ctfn_submissions / ctfn_settings</dd>
              </div>
            </dl>
          </div>

          <div className="subcard">
            <div className="subcard-title" style={{ marginBottom: '.7rem' }}>
              <ShieldCheck size={17} color="#10B981" />
              <span>Cloudinary Document Upload Policy</span>
            </div>
            <dl className="review-dl">
              <div>
                <dt className="review-dt">Cloud Name</dt>
                <dd className="review-dd ctfn-mono">{cloudinaryInfo.cloudName || '—'}</dd>
              </div>
              <div>
                <dt className="review-dt">Upload Preset</dt>
                <dd className="review-dd ctfn-mono">{cloudinaryInfo.uploadPreset || '—'}</dd>
              </div>
              <div>
                <dt className="review-dt">Target Folder</dt>
                <dd className="review-dd ctfn-mono">{cloudinaryInfo.folder || '—'}</dd>
              </div>
              <div>
                <dt className="review-dt">Max File Size</dt>
                <dd className="review-dd">{UPLOAD_POLICY.maxFileSizeLabel} (PDF, JPG, JPEG, PNG)</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Configurable Filing Preferences */}
        {loading ? (
          <div className="empty-box">
            <Loader2 size={24} className="ctfn-spin" color="#22D3EE" />
            <span>Loading portal configuration from Cloud Firestore...</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="stack">
            <div className="field">
              <label htmlFor="settings-portal-title">Portal Display Title</label>
              <input
                id="settings-portal-title"
                type="text"
                className="input"
                value={formValues.portalTitle}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, portalTitle: e.target.value }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="settings-declaration-text">Default Declaration Statement</label>
              <textarea
                id="settings-declaration-text"
                className="input"
                value={formValues.defaultDeclarationStatement}
                onChange={(e) =>
                  setFormValues((prev) => ({
                    ...prev,
                    defaultDeclarationStatement: e.target.value,
                  }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="settings-schema-notice">Compliance Schema Notice Banner</label>
              <textarea
                id="settings-schema-notice"
                className="input"
                value={formValues.schemaNotice}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, schemaNotice: e.target.value }))
                }
              />
            </div>

            <label className="check" htmlFor="settings-autosave">
              <input
                id="settings-autosave"
                type="checkbox"
                checked={Boolean(formValues.autoSaveEnabled)}
                onChange={(e) =>
                  setFormValues((prev) => ({ ...prev, autoSaveEnabled: e.target.checked }))
                }
              />
              <div>
                <div style={{ fontWeight: 700, color: 'var(--text)' }}>
                  Enable Automatic Firestore Draft Saving
                </div>
                <small style={{ display: 'block' }}>
                  Automatically saves entered form section updates to Cloud Firestore while editing.
                </small>
              </div>
            </label>

            <div className="row between">
              <button type="button" className="btn" onClick={handleReset} disabled={saving}>
                <RotateCcw size={15} />
                <span>Restore Defaults</span>
              </button>

              <button type="submit" className="btn btn-gold" disabled={saving || !firebaseConfigured}>
                {saving ? (
                  <Loader2 size={15} className="ctfn-spin" />
                ) : (
                  <Save size={15} />
                )}
                <span>{saving ? 'Saving...' : 'Save Settings'}</span>
              </button>
            </div>
          </form>
        )}

        <div className="notice" style={{ marginTop: '1.25rem', marginBottom: 0 }}>
          <SettingsIcon size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Ensure your deployed Cloud Firestore rules include <code>ctfn_settings/portal_config</code>{' '}
            if saving portal preferences in production.
          </span>
        </div>
      </section>
    </div>
  );
}
