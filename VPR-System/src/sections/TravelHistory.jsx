import FormField from '../components/FormField';
import { YES_NO } from '../data/options';

export default function TravelHistory({ data, errors = {}, onChange }) {
  const hasTraveled = data.hasTraveled === 'Yes';

  return (
    <div className="form-grid">
      <FormField label="Have you traveled internationally before?" span2>
        <select value={data.hasTraveled} onChange={(e) => onChange({ hasTraveled: e.target.value })}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      {!hasTraveled ? (
        <div className="notice span-2">
          No prior international travel declared. You may proceed to Family Background.
        </div>
      ) : (
        <>
          <FormField label="Countries Visited" error={errors.countries} required span2>
            <input
              type="text"
              value={data.countries}
              onChange={(e) => onChange({ countries: e.target.value })}
              placeholder="e.g., Singapore, Malaysia, UAE, United Kingdom"
            />
          </FormField>

          <FormField label="Travel Dates / Years" error={errors.dates} required>
            <input
              type="text"
              value={data.dates}
              onChange={(e) => onChange({ dates: e.target.value })}
              placeholder="e.g., Mar 2022, Aug 2024"
            />
          </FormField>

          <FormField label="Visa Types Held" error={errors.visaTypes} required>
            <input
              type="text"
              value={data.visaTypes}
              onChange={(e) => onChange({ visaTypes: e.target.value })}
              placeholder="e.g., Tourist / Business Visit"
            />
          </FormField>

          <FormField label="Stay Duration per Trip" error={errors.stayDuration}>
            <input
              type="text"
              value={data.stayDuration}
              onChange={(e) => onChange({ stayDuration: e.target.value })}
              placeholder="e.g., 7–14 days"
            />
          </FormField>

          <FormField label="Approval / Refusal Notes" error={errors.approvalRefusal}>
            <input
              type="text"
              value={data.approvalRefusal}
              onChange={(e) => onChange({ approvalRefusal: e.target.value })}
              placeholder="e.g., All visas approved and complied with return dates"
            />
          </FormField>
        </>
      )}
    </div>
  );
}
