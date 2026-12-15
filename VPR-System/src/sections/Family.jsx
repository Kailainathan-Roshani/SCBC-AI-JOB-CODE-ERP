import FormField from '../components/FormField';
import { YES_NO } from '../data/options';

export default function Family({ data, errors = {}, onChange }) {
  return (
    <div className="form-grid">
      <FormField label="Father's Full Name & Occupation / Status" error={errors.father} required>
        <input
          type="text"
          value={data.father}
          onChange={(e) => onChange({ father: e.target.value })}
          placeholder="e.g., S. Perera (Retired Teacher)"
        />
      </FormField>

      <FormField label="Mother's Full Name & Occupation / Status" error={errors.mother} required>
        <input
          type="text"
          value={data.mother}
          onChange={(e) => onChange({ mother: e.target.value })}
          placeholder="e.g., M. Silva (Homemaker)"
        />
      </FormField>

      <FormField label="Spouse Name & Occupation (if applicable)" error={errors.spouse}>
        <input
          type="text"
          value={data.spouse}
          onChange={(e) => onChange({ spouse: e.target.value })}
          placeholder="Leave blank if single"
        />
      </FormField>

      <FormField label="Children Details (Names / Ages)" error={errors.children}>
        <input
          type="text"
          value={data.children}
          onChange={(e) => onChange({ children: e.target.value })}
          placeholder="e.g., 2 children (ages 8, 5) or None"
        />
      </FormField>

      <FormField label="Any Family Members Living Abroad?" span2>
        <select value={data.membersAbroad} onChange={(e) => onChange({ membersAbroad: e.target.value })}>
          {YES_NO.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </FormField>

      {data.membersAbroad === 'Yes' && (
        <FormField
          label="Relationship & Country of Family Members Abroad"
          error={errors.relationshipAbroad}
          required
          span2
        >
          <textarea
            rows={2}
            value={data.relationshipAbroad}
            onChange={(e) => onChange({ relationshipAbroad: e.target.value })}
            placeholder="e.g., Sister — Citizen in Melbourne, Australia"
          />
        </FormField>
      )}
    </div>
  );
}
