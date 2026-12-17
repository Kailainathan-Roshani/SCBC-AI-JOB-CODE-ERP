import {
  districtsByProvince,
  provinces,
} from "../../data/sriLankaData.js";
import { addWorkingDays } from "../../utils/form13Validation.js";

export default function Step2AddressChange({
  formData = {},
  onFieldChange,
  onFieldsChange,
  onFieldBlur,
  errors = {},
}) {
  const selectedProvince = formData.province || "";
  const availableDistricts = selectedProvince
    ? districtsByProvince[selectedProvince] || []
    : [];

  const minEffectiveDate = formData.boardResolutionDate
    ? addWorkingDays(formData.boardResolutionDate, 5)
    : "";

  function fieldClass(name) {
    return errors[name] ? "field has-error" : "field";
  }

  function handleProvinceChange(e) {
    onFieldsChange({
      province: e.target.value,
      district: "",
    });
  }

  return (
    <div className="form-grid">
      <div
        className={fieldClass("newOfficeAddress")}
        style={{ gridColumn: "1 / -1" }}
      >
        <label htmlFor="f13-newOfficeAddress">
          New Registered Office Address <span className="req">*</span>
        </label>
        <textarea
          id="f13-newOfficeAddress"
          rows={3}
          placeholder="No. 45, Galle Road, Colombo 03"
          value={formData.newOfficeAddress || ""}
          onChange={(e) => onFieldChange("newOfficeAddress", e.target.value)}
          onBlur={onFieldBlur}
          required
        />
        {errors.newOfficeAddress && (
          <p className="err">{errors.newOfficeAddress}</p>
        )}
      </div>

      <div className={fieldClass("province")}>
        <label htmlFor="f13-province">Province</label>
        <select
          id="f13-province"
          value={selectedProvince}
          onChange={handleProvinceChange}
          onBlur={onFieldBlur}
        >
          <option value="">Select province</option>
          {provinces.map((prov) => (
            <option key={prov} value={prov}>
              {prov}
            </option>
          ))}
        </select>
        {errors.province && <p className="err">{errors.province}</p>}
      </div>

      <div className={fieldClass("district")}>
        <label htmlFor="f13-district">District</label>
        <select
          id="f13-district"
          value={formData.district || ""}
          onChange={(e) => onFieldChange("district", e.target.value)}
          onBlur={onFieldBlur}
          disabled={!selectedProvince}
        >
          <option value="">
            {selectedProvince ? "Select district" : "Select province first"}
          </option>
          {availableDistricts.map((dist) => (
            <option key={dist} value={dist}>
              {dist}
            </option>
          ))}
        </select>
        {errors.district && <p className="err">{errors.district}</p>}
      </div>

      <div className={fieldClass("boardResolutionDate")}>
        <label htmlFor="f13-boardResolutionDate">Board Resolution Date</label>
        <input
          id="f13-boardResolutionDate"
          type="date"
          value={formData.boardResolutionDate || ""}
          onChange={(e) => onFieldChange("boardResolutionDate", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.boardResolutionDate && (
          <p className="err">{errors.boardResolutionDate}</p>
        )}
      </div>

      <div className={fieldClass("effectiveDate")}>
        <label htmlFor="f13-effectiveDate">
          Effective Date of Change <span className="req">*</span>
        </label>
        <input
          id="f13-effectiveDate"
          type="date"
          min={minEffectiveDate || undefined}
          value={formData.effectiveDate || ""}
          onChange={(e) => onFieldChange("effectiveDate", e.target.value)}
          onBlur={onFieldBlur}
          required
        />
        {minEffectiveDate && !errors.effectiveDate && (
          <span className="hint">
            Earliest valid date (5 working days after resolution):{" "}
            {minEffectiveDate}
          </span>
        )}
        {errors.effectiveDate && <p className="err">{errors.effectiveDate}</p>}
      </div>

      <div
        className={fieldClass("changeReason")}
        style={{ gridColumn: "1 / -1" }}
      >
        <label htmlFor="f13-changeReason">Reason for Change</label>
        <textarea
          id="f13-changeReason"
          rows={3}
          placeholder="State the reason for relocating the registered office..."
          value={formData.changeReason || ""}
          onChange={(e) => onFieldChange("changeReason", e.target.value)}
          onBlur={onFieldBlur}
        />
        {errors.changeReason && <p className="err">{errors.changeReason}</p>}
      </div>
    </div>
  );
}
