import {
  AUTHORIZED_SIGNATORIES,
  SIGNATORY_POSITIONS,
} from "../../utils/form13Validation.js";

export default function Step3DirectorSecretary({
  formData = {},
  onFieldChange,
  onFieldBlur,
  errors = {},
}) {
  function fieldClass(name) {
    return errors[name] ? "field has-error" : "field";
  }

  return (
    <div className="form-grid">
      <div className={fieldClass("signatoryName")}>
        <label htmlFor="f13-signatoryName">
          Signing Director / Secretary Name
        </label>
        <input
          id="f13-signatoryName"
          type="text"
          placeholder="Full name of signing officer"
          value={formData.signatoryName || ""}
          onChange={(e) => onFieldChange("signatoryName", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.signatoryName && <p className="err">{errors.signatoryName}</p>}
      </div>

      <div className={fieldClass("signatoryPosition")}>
        <label htmlFor="f13-signatoryPosition">Position</label>
        <select
          id="f13-signatoryPosition"
          value={formData.signatoryPosition || ""}
          onChange={(e) => onFieldChange("signatoryPosition", e.target.value)}
          onBlur={onFieldBlur}
        >
          <option value="">Select position</option>
          {SIGNATORY_POSITIONS.map((pos) => (
            <option key={pos} value={pos}>
              {pos}
            </option>
          ))}
        </select>
        {errors.signatoryPosition && (
          <p className="err">{errors.signatoryPosition}</p>
        )}
      </div>

      <div className={fieldClass("signatoryNic")}>
        <label htmlFor="f13-signatoryNic">NIC Number</label>
        <input
          id="f13-signatoryNic"
          type="text"
          placeholder="e.g. 198512345678 or 851234567V"
          value={formData.signatoryNic || ""}
          onChange={(e) => onFieldChange("signatoryNic", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.signatoryNic && <p className="err">{errors.signatoryNic}</p>}
      </div>

      <div className={fieldClass("authorizedSignatory")}>
        <label htmlFor="f13-authorizedSignatory">Authorized Signatory</label>
        <select
          id="f13-authorizedSignatory"
          value={formData.authorizedSignatory || ""}
          onChange={(e) => onFieldChange("authorizedSignatory", e.target.value)}
          onBlur={onFieldBlur}
        >
          <option value="">Select authorized signatory</option>
          {AUTHORIZED_SIGNATORIES.map((sig) => (
            <option key={sig} value={sig}>
              {sig}
            </option>
          ))}
        </select>
        {errors.authorizedSignatory && (
          <p className="err">{errors.authorizedSignatory}</p>
        )}
      </div>
    </div>
  );
}
