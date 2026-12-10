import FormField from '../components/FormField';
import { GENDERS, MARITAL_STATUSES } from '../data/options';
import { getDistrictsByProvince, PROVINCES } from '../data/provinces';
import { calculateAgeFromDob } from '../lib/formSchema';

export default function PersonalInfo({ data, errors = {}, onChange }) {
  const districts = getDistrictsByProvince(data.province);

  const setField = (field, value) => {
    const patch = { [field]: value };
    if (field === 'dob') {
      patch.age = calculateAgeFromDob(value);
    }
    if (field === 'province') {
      patch.district = '';
    }
    onChange(patch);
  };

  return (
    <div className="form-grid">
      <FormField label="Full Name" error={errors.fullName} required>
        <input
          type="text"
          value={data.fullName}
          onChange={(e) => setField('fullName', e.target.value)}
          placeholder="e.g., Kamal Perera"
        />
      </FormField>

      <FormField label="Name with Initials" error={errors.nameWithInitials} required>
        <input
          type="text"
          value={data.nameWithInitials}
          onChange={(e) => setField('nameWithInitials', e.target.value)}
          placeholder="e.g., K. A. Perera"
        />
      </FormField>

      <FormField label="NIC Number" error={errors.nic} required>
        <input
          type="text"
          value={data.nic}
          onChange={(e) => setField('nic', e.target.value)}
          placeholder="e.g., 199512345678 or 951234567V"
        />
      </FormField>

      <FormField label="Passport Number" error={errors.passport} required>
        <input
          type="text"
          value={data.passport}
          onChange={(e) => setField('passport', e.target.value)}
          placeholder="e.g., N9876543"
        />
      </FormField>

      <FormField label="Date of Birth" error={errors.dob} required>
        <input
          type="date"
          value={data.dob}
          onChange={(e) => setField('dob', e.target.value)}
        />
      </FormField>

      <FormField label="Age (Auto-calculated)" hint="Computed from Date of Birth">
        <input type="text" value={data.age ? `${data.age} years` : ''} readOnly placeholder="Auto-calculated" />
      </FormField>

      <FormField label="Gender" error={errors.gender} required>
        <select value={data.gender} onChange={(e) => setField('gender', e.target.value)}>
          <option value="">Select gender</option>
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Marital Status" error={errors.maritalStatus} required>
        <select value={data.maritalStatus} onChange={(e) => setField('maritalStatus', e.target.value)}>
          <option value="">Select marital status</option>
          {MARITAL_STATUSES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Nationality" error={errors.nationality} required>
        <input
          type="text"
          value={data.nationality}
          onChange={(e) => setField('nationality', e.target.value)}
          placeholder="e.g., Sri Lankan"
        />
      </FormField>

      <FormField label="Contact Number" error={errors.contact} required>
        <input
          type="tel"
          value={data.contact}
          onChange={(e) => setField('contact', e.target.value)}
          placeholder="e.g., +94 77 123 4567"
        />
      </FormField>

      <FormField label="WhatsApp Number" error={errors.whatsapp}>
        <input
          type="tel"
          value={data.whatsapp}
          onChange={(e) => setField('whatsapp', e.target.value)}
          placeholder="e.g., +94 77 123 4567"
        />
      </FormField>

      <FormField label="Email Address" error={errors.email} required>
        <input
          type="email"
          value={data.email}
          onChange={(e) => setField('email', e.target.value)}
          placeholder="applicant@example.com"
        />
      </FormField>

      <FormField label="Province" error={errors.province} required>
        <select value={data.province} onChange={(e) => setField('province', e.target.value)}>
          <option value="">Select province</option>
          {PROVINCES.map((p) => (
            <option key={p.name} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="District" error={errors.district} required>
        <select
          value={data.district}
          onChange={(e) => setField('district', e.target.value)}
          disabled={!data.province}
        >
          <option value="">{data.province ? 'Select district' : 'Select province first'}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </FormField>

      <FormField label="Residential Address" error={errors.address} required span2>
        <textarea
          rows={2}
          value={data.address}
          onChange={(e) => setField('address', e.target.value)}
          placeholder="House No, Street, City"
        />
      </FormField>
    </div>
  );
}
