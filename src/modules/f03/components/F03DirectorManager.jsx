import { Plus, Trash2, UserCheck } from 'lucide-react';

export default function F03DirectorManager({
  directors = [],
  errors = {},
  locked = false,
  onAdd,
  onRemove,
  onChange,
}) {
  return (
    <div className="f03-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16 }}>Director Management</h3>
          <div style={{ fontSize: 12, color: '#94A3B8' }}>
            Add all directors dynamically. Upload Director NIC Copies in the Document Management section.
          </div>
        </div>
        {!locked && (
          <button type="button" className="f03-btn f03-btn-emerald" onClick={onAdd}>
            <Plus size={15} /> Add Director
          </button>
        )}
      </div>

      {errors.directors && <div className="f03-alert f03-alert-err">{errors.directors}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {directors.map((dir, idx) => (
          <div key={dir.id || idx} className="f03-card-sub">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <UserCheck size={15} color="#22D3EE" />
                <strong style={{ fontSize: 14 }}>
                  Director #{idx + 1}{dir.directorName ? ` — ${dir.directorName}` : ''}
                </strong>
              </div>
              {!locked && directors.length > 1 && (
                <button
                  type="button"
                  className="f03-btn f03-btn-danger"
                  style={{ padding: '4px 10px' }}
                  onClick={() => onRemove(idx)}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>

            <div className="f03-form-grid">
              <div className="f03-field">
                <label>Director Full Name<span className="req">*</span></label>
                <input
                  value={dir.directorName || ''}
                  onChange={(e) => onChange(idx, 'directorName', e.target.value)}
                  placeholder="Full legal name"
                  disabled={locked}
                />
                {errors[`directors.${idx}.directorName`] && (
                  <span className="f03-err-text">{errors[`directors.${idx}.directorName`]}</span>
                )}
              </div>

              <div className="f03-field">
                <label>NIC / Identification Number<span className="req">*</span></label>
                <input
                  value={dir.nicOrPassport || ''}
                  onChange={(e) => onChange(idx, 'nicOrPassport', e.target.value.toUpperCase())}
                  placeholder="NIC or Passport No."
                  disabled={locked}
                />
                {errors[`directors.${idx}.nicOrPassport`] && (
                  <span className="f03-err-text">{errors[`directors.${idx}.nicOrPassport`]}</span>
                )}
              </div>

              <div className="f03-field">
                <label>Contact Number</label>
                <input
                  type="tel"
                  value={dir.contactNumber || ''}
                  onChange={(e) => onChange(idx, 'contactNumber', e.target.value)}
                  placeholder="+94 7X XXX XXXX"
                  disabled={locked}
                />
                {errors[`directors.${idx}.contactNumber`] && (
                  <span className="f03-err-text">{errors[`directors.${idx}.contactNumber`]}</span>
                )}
              </div>

              <div className="f03-field">
                <label>Email Address (If Available)</label>
                <input
                  type="email"
                  value={dir.email || ''}
                  onChange={(e) => onChange(idx, 'email', e.target.value)}
                  placeholder="director@company.lk"
                  disabled={locked}
                />
                {errors[`directors.${idx}.email`] && (
                  <span className="f03-err-text">{errors[`directors.${idx}.email`]}</span>
                )}
              </div>
            </div>

            <div className="f03-field" style={{ marginTop: 10 }}>
              <label>Additional Remarks</label>
              <input
                value={dir.remarks || ''}
                onChange={(e) => onChange(idx, 'remarks', e.target.value)}
                placeholder="Optional director note"
                disabled={locked}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
