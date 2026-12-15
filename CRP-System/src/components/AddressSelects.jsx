import {
  districtsByProvince,
  dsByDistrict,
  provinces,
} from "../data/sriLankaData.js";

const allDistricts = provinces.flatMap((prov) =>
  (districtsByProvince[prov] || []).map((dist) => ({ dist, prov }))
);

/**
 * Province / District / DS Office dropdowns. All three are always visible and
 * enabled. Picking a lower level auto-fills the levels above it; picking a
 * higher level narrows the lists below it.
 */
export default function AddressSelects({
  value = {},
  onChange,
  errors = {},
  onBlur,
  idPrefix = "addr",
}) {
  const province = value.province || "";
  const district = value.district || "";
  const dsOffice = value.dsOffice || "";

  const availableDistricts = province ? districtsByProvince[province] || [] : null;

  function handleProvinceChange(e) {
    const next = e.target.value;
    const keepDistrict =
      next && (districtsByProvince[next] || []).includes(district);
    onChange({
      province: next,
      district: keepDistrict ? district : "",
      dsOffice: keepDistrict ? dsOffice : "",
    });
  }

  function handleDistrictChange(e) {
    const next = e.target.value;
    if (!next) {
      onChange({ district: "", dsOffice: "" });
      return;
    }
    const owner = allDistricts.find((d) => d.dist === next);
    const keepDs = (dsByDistrict[next] || []).includes(dsOffice);
    onChange({
      province: owner ? owner.prov : province,
      district: next,
      dsOffice: keepDs ? dsOffice : "",
    });
  }

  function handleDsChange(e) {
    const next = e.target.value;
    if (!next) {
      onChange({ dsOffice: "" });
      return;
    }
    const ownerDistrict =
      district && (dsByDistrict[district] || []).includes(next)
        ? district
        : e.target.selectedOptions[0]?.dataset.district || district;
    const owner = allDistricts.find((d) => d.dist === ownerDistrict);
    onChange({
      province: owner ? owner.prov : province,
      district: ownerDistrict,
      dsOffice: next,
    });
  }

  return (
    <>
      <div className={errors.province ? "field has-error" : "field"}>
        <label htmlFor={`${idPrefix}-province`}>Province</label>
        <select
          id={`${idPrefix}-province`}
          value={province}
          onChange={handleProvinceChange}
          onBlur={onBlur}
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

      <div className={errors.district ? "field has-error" : "field"}>
        <label htmlFor={`${idPrefix}-district`}>District</label>
        <select
          id={`${idPrefix}-district`}
          value={district}
          onChange={handleDistrictChange}
          onBlur={onBlur}
        >
          <option value="">Select district</option>
          {availableDistricts
            ? availableDistricts.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))
            : provinces.map((prov) => (
                <optgroup key={prov} label={prov}>
                  {(districtsByProvince[prov] || []).map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </optgroup>
              ))}
        </select>
        {errors.district && <p className="err">{errors.district}</p>}
      </div>

      <div className={errors.dsOffice ? "field has-error" : "field"}>
        <label htmlFor={`${idPrefix}-dsOffice`}>DS Office</label>
        <select
          id={`${idPrefix}-dsOffice`}
          value={dsOffice}
          onChange={handleDsChange}
          onBlur={onBlur}
        >
          <option value="">Select DS office</option>
          {district
            ? (dsByDistrict[district] || []).map((ds) => (
                <option key={ds} value={ds} data-district={district}>
                  {ds}
                </option>
              ))
            : (availableDistricts || allDistricts.map((d) => d.dist)).map(
                (dist) => (
                  <optgroup key={dist} label={dist}>
                    {(dsByDistrict[dist] || []).map((ds) => (
                      <option key={`${dist}-${ds}`} value={ds} data-district={dist}>
                        {ds}
                      </option>
                    ))}
                  </optgroup>
                )
              )}
        </select>
        {errors.dsOffice && <p className="err">{errors.dsOffice}</p>}
      </div>
    </>
  );
}
