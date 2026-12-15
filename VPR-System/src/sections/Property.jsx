import FormField from '../components/FormField';
import { YES_NO } from '../data/options';

export default function Property({ data, errors = {}, onChange }) {
  return (
    <div className="form-grid">
      <FormField label="Land Ownership?">
        <select value={data.landOwnership} onChange={(e) => onChange({ landOwnership: e.target.value })}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="House / Residential Property Ownership?">
        <select value={data.houseOwnership} onChange={(e) => onChange({ houseOwnership: e.target.value })}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Vehicle Ownership?">
        <select value={data.vehicleOwnership} onChange={(e) => onChange({ vehicleOwnership: e.target.value })}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Estimated Total Asset Value (LKR)" error={errors.estimatedValue}>
        <input
          type="number"
          min="0"
          value={data.estimatedValue}
          onChange={(e) => onChange({ estimatedValue: e.target.value })}
          placeholder="e.g., 18500000"
        />
      </FormField>

      <FormField label="Property & Asset Details (Deed / Registration / Location)" error={errors.details} span2>
        <textarea
          rows={3}
          value={data.details}
          onChange={(e) => onChange({ details: e.target.value })}
          placeholder="Describe owned land, house, or vehicles (locations, deed numbers, vehicle numbers)"
        />
      </FormField>

      <FormField label="Other Assets / Investments" error={errors.otherAssets} span2>
        <input
          type="text"
          value={data.otherAssets}
          onChange={(e) => onChange({ otherAssets: e.target.value })}
          placeholder="e.g., Shares, treasury bills, jewelry, insurance policies"
        />
      </FormField>
    </div>
  );
}
