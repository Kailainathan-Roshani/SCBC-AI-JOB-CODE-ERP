import FormField from '../components/FormField';
import { COUNTRIES, VISA_CATEGORIES, VISA_TYPES, YES_NO } from '../data/options';
import { calculateDurationDays } from '../lib/formSchema';

export default function VisaDetails({ data, errors = {}, onChange }) {
  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'travelDate') {
      patch.duration = calculateDurationDays(value, data.returnDate);
    }
    if (field === 'returnDate') {
      patch.duration = calculateDurationDays(data.travelDate, value);
    }
    onChange(patch);
  };

  return (
    <div className="form-grid">
      <FormField label="Visa Type" error={errors.visaType} required>
        <select value={data.visaType} onChange={(e) => setField('visaType', e.target.value)}>
          <option value="">Select visa type</option>
          {VISA_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Visa Category" error={errors.category} required>
        <select value={data.category} onChange={(e) => setField('category', e.target.value)}>
          <option value="">Select category</option>
          {VISA_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Destination Country" error={errors.destination} required>
        <select value={data.destination} onChange={(e) => setField('destination', e.target.value)}>
          <option value="">Select destination country</option>
          {COUNTRIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Embassy / High Commission" error={errors.embassy} required>
        <input
          type="text"
          value={data.embassy}
          onChange={(e) => setField('embassy', e.target.value)}
          placeholder="e.g., Australian High Commission, Colombo"
        />
      </FormField>

      <FormField label="Intended Application Date" error={errors.applicationDate}>
        <input
          type="date"
          value={data.applicationDate}
          onChange={(e) => setField('applicationDate', e.target.value)}
        />
      </FormField>

      <FormField label="Number of Applicants" error={errors.applicants} required>
        <input
          type="number"
          min="1"
          value={data.applicants}
          onChange={(e) => setField('applicants', e.target.value)}
        />
      </FormField>

      <FormField label="Intended Travel Date" error={errors.travelDate} required>
        <input
          type="date"
          value={data.travelDate}
          onChange={(e) => setField('travelDate', e.target.value)}
        />
      </FormField>

      <FormField label="Intended Return Date" error={errors.returnDate} required>
        <input
          type="date"
          value={data.returnDate}
          onChange={(e) => setField('returnDate', e.target.value)}
        />
      </FormField>

      <FormField label="Duration of Stay (Auto-calculated)" hint="Days between travel and return dates">
        <input
          type="text"
          value={data.duration !== '' ? `${data.duration} days` : ''}
          readOnly
          placeholder="Auto-calculated"
        />
      </FormField>

      <FormField label="Any Previous Visa Refusal?" error={errors.prevRefusal}>
        <select value={data.prevRefusal} onChange={(e) => setField('prevRefusal', e.target.value)}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Detailed Purpose of Travel" error={errors.purpose} required span2>
        <textarea
          rows={3}
          value={data.purpose}
          onChange={(e) => setField('purpose', e.target.value)}
          placeholder="Explain the itinerary, purpose, and planned activities"
        />
      </FormField>

      {data.prevRefusal === 'Yes' && (
        <FormField label="Previous Refusal Details" error={errors.prevDetails} required span2>
          <textarea
            rows={2}
            value={data.prevDetails}
            onChange={(e) => setField('prevDetails', e.target.value)}
            placeholder="Country, year, visa category, and stated refusal reason"
          />
        </FormField>
      )}
    </div>
  );
}
