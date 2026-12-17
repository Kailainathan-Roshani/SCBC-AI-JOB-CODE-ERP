import { PRESENTER_RELATIONSHIPS } from "../../utils/form13Validation.js";

export default function Step4PresenterInfo({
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
      <div className={fieldClass("presenterFullName")}>
        <label htmlFor="f13-presenterFullName">Presenter Full Name</label>
        <input
          id="f13-presenterFullName"
          type="text"
          placeholder="Full name"
          value={formData.presenterFullName || ""}
          onChange={(e) => onFieldChange("presenterFullName", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.presenterFullName && (
          <p className="err">{errors.presenterFullName}</p>
        )}
      </div>

      <div className={fieldClass("presenterNic")}>
        <label htmlFor="f13-presenterNic">NIC Number</label>
        <input
          id="f13-presenterNic"
          type="text"
          placeholder="e.g. 199012345678 or 901234567V"
          value={formData.presenterNic || ""}
          onChange={(e) => onFieldChange("presenterNic", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.presenterNic && <p className="err">{errors.presenterNic}</p>}
      </div>

      <div className={fieldClass("presenterContact")}>
        <label htmlFor="f13-presenterContact">Contact Number</label>
        <input
          id="f13-presenterContact"
          type="tel"
          placeholder="+94 77 123 4567"
          value={formData.presenterContact || ""}
          onChange={(e) => onFieldChange("presenterContact", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.presenterContact && (
          <p className="err">{errors.presenterContact}</p>
        )}
      </div>

      <div className={fieldClass("presenterEmail")}>
        <label htmlFor="f13-presenterEmail">Email Address</label>
        <input
          id="f13-presenterEmail"
          type="email"
          placeholder="presenter@company.lk"
          value={formData.presenterEmail || ""}
          onChange={(e) => onFieldChange("presenterEmail", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.presenterEmail && (
          <p className="err">{errors.presenterEmail}</p>
        )}
      </div>

      <div className={fieldClass("presenterRelationship")}>
        <label htmlFor="f13-presenterRelationship">
          Relationship to Company
        </label>
        <select
          id="f13-presenterRelationship"
          value={formData.presenterRelationship || ""}
          onChange={(e) =>
            onFieldChange("presenterRelationship", e.target.value)
          }
          onBlur={onFieldBlur}
        >
          <option value="">Select relationship</option>
          {PRESENTER_RELATIONSHIPS.map((rel) => (
            <option key={rel} value={rel}>
              {rel}
            </option>
          ))}
        </select>
        {errors.presenterRelationship && (
          <p className="err">{errors.presenterRelationship}</p>
        )}
      </div>
    </div>
  );
}
