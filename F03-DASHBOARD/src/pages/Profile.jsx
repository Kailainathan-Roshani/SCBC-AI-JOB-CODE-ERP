import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useApplications } from '../services/ApplicationsContext';
import { updateStaff } from '../services/staffService';
import { fmtDateTime, show } from '../utils/format';
import { EmptyState, ErrorState, Spinner } from '../components/ui';
import StaffForm from '../components/StaffForm';

export default function Profile() {
  const { current, applications, loading, error } = useApplications();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  if (loading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  if (!current) return <EmptyState title="No staff member selected">Choose someone under <strong>Working As</strong> in the sidebar, or <Link to="/staff">add staff</Link>.</EmptyState>;

  const mine = applications.filter((a) => a.createdBy?.id === current.id).length;
  async function save(values) {
    setBusy(true);
    try {
      // the profile page edits basic details only – never the status
      const { fullName, employeeId, designation, phone, email } = values;
      const changed = await updateStaff(current, { fullName, employeeId, designation, phone, email }, current);
      toast.success(changed ? 'Profile updated.' : 'No changes to save.');
      setEditing(false);
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }
  return (
    <section className="glass" style={{ maxWidth: 720 }}>
      <h2>{current.fullName}</h2>
      {editing ? <StaffForm initial={current} onSubmit={save} onCancel={() => setEditing(false)} busy={busy} /> : (
        <>
          <dl className="kvs kvs-3">
            {[['Staff ID', current.id], ['Employee ID', show(current.employeeId)], ['Designation', show(current.designation)], ['Phone', show(current.phone)], ['Email', show(current.email)], ['Date added', fmtDateTime(current.dateAdded)], ['Applications created', mine]]
              .map(([k, v]) => <div className="kv" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <button type="button" className="btn btn-gold" onClick={() => setEditing(true)}>Edit Profile</button>
        </>
      )}
    </section>
  );
}
