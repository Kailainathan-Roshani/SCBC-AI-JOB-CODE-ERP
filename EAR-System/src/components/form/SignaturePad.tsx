import React, { useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import { FiCheck, FiEdit3, FiRotateCcw } from 'react-icons/fi';
import { uploadFileToStorage } from '../../utils/earHelpers';

interface SignaturePadProps {
  earRef: string;
  value: string;
  disabled?: boolean;
  error?: string;
  onChange: (signatureUrl: string) => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  earRef,
  value,
  disabled = false,
  error,
  onChange,
}) => {
  const sigRef = useRef<SignatureCanvas | null>(null);
  const [saving, setSaving] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleClear = () => {
    sigRef.current?.clear();
    setLocalError(null);
    onChange('');
  };

  const handleSaveSignature = async () => {
    if (!sigRef.current || sigRef.current.isEmpty()) {
      setLocalError('Please draw your signature before saving.');
      return;
    }

    setLocalError(null);
    setSaving(true);

    try {
      const canvas = sigRef.current.getCanvas();
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error('Failed to export signature image.'));
        }, 'image/png');
      });

      const safeRef = earRef || `TEMP-${Date.now()}`;
      const storagePath = `ear/${safeRef}/signature.png`;
      const downloadUrl = await uploadFileToStorage(
        storagePath,
        blob,
        'system',
        safeRef,
        'image/png'
      );

      onChange(downloadUrl);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to upload signature.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="field">
      <label>
        Auditor Signature <span aria-hidden="true">*</span>
      </label>

      {value ? (
        <div className="panel-card">
          <div className="row between">
            <span className="badge ok">
              <FiCheck aria-hidden="true" /> Signature Saved
            </span>
            {!disabled ? (
              <button type="button" className="btn btn-sm" onClick={handleClear}>
                <FiRotateCcw aria-hidden="true" />
                <span>Re-sign</span>
              </button>
            ) : null}
          </div>
          <img
            src={value}
            alt="Saved auditor signature"
            style={{ maxHeight: 110, marginTop: 12, background: '#ffffff', borderRadius: 6, padding: 6 }}
          />
        </div>
      ) : (
        <div className="panel-card">
          <div className="hint">
            <FiEdit3 aria-hidden="true" /> Sign inside the canvas below, then click &ldquo;Save Signature&rdquo;.
          </div>
          <div
            style={{
              background: '#ffffff',
              borderRadius: 8,
              overflow: 'hidden',
              marginTop: 8,
              marginBottom: 8,
            }}
          >
            <SignatureCanvas
              ref={sigRef}
              penColor="#0B0F19"
              canvasProps={{
                width: 520,
                height: 160,
                'aria-label': 'Auditor signature canvas',
                style: { width: '100%', height: '160px', display: 'block' },
              }}
            />
          </div>
          {!disabled ? (
            <div className="row">
              <button type="button" className="btn btn-sm" onClick={handleClear} disabled={saving}>
                <FiRotateCcw aria-hidden="true" />
                <span>Clear</span>
              </button>
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={handleSaveSignature}
                disabled={saving}
              >
                <FiCheck aria-hidden="true" />
                <span>{saving ? 'Saving Signature...' : 'Save Signature'}</span>
              </button>
            </div>
          ) : null}
        </div>
      )}

      {localError || error ? (
        <div className="err" role="alert">
          {localError || error}
        </div>
      ) : null}
    </div>
  );
};
