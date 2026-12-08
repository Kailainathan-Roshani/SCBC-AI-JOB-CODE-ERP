import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Pencil, Power, Search, UserPlus } from 'lucide-react';
import { useApplications } from '../services/ApplicationsContext';
import { addStaff, updateStaff } from '../services/staffService';
import { fmtDateTime, show } from '../utils/format';
import { ConfirmDialog, EmptyState, ErrorState, Spinner } from '../components/ui';
import StaffForm from '../components/StaffForm';

function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="glass modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>{children}
      </div>
    </div>
  );
}

export default function Staff() {
  const { staff, current, loading, error, setWorkingAs } = useApplications();
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null); // {type:'add'|'edit'|'view', person?}
  const [toggle, setToggle] = useState(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? staff.filter((p) => `${p.id} ${p.fullName} ${p.employeeId} ${p.designation} ${p.email} ${p.phone}`.toLowerCase().includes(s)) : staff;
  }, [staff, q]);

  if (loading) return <Spinner label="Loading staff…" />;
  if (error) return <ErrorState error={error} />;

  const canAdd = staff.length === 0 || current;

  async function save(values) {
    setBusy(true);
    try {
      if (modal.type === 'add') {
        const id = await addStaff(values, current, staff.length);
        toast.success(`${values.fullName} added (${id}).`);
        if (staff.length === 0) setWorkingAs(id); // the first staff member is the obvious "working as"
      } else {
        const changed = await updateStaff(modal.person, values, current);
        toast.success(changed ? 'Staff updated.' : 'No changes to save.');
      }
      setModal(null);
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }

  async function doToggle() {
    setBusy(true);
    try {
      const next = toggle.status === 'Active' ? 'Inactive' : 'Active';
      await updateStaff(toggle, { status: next }, current);
      toast.success(`${toggle.fullName} is now ${next.toLowerCase()}.`);
      setToggle(null);
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  }

  return (
    <div className="stack">
      <div className="notice">
        This is a staff <strong>directory</strong>, not a login system. “Working As” records who did something but cannot verify who is actually using the computer.
      </div>
      <section className="glass">
        <div className="row between toolbar-actions">
          <div className="field grow" style={{ marginBottom: 0 }}>
            <label htmlFor="staff-q">Search staff</label>
            <div className="search-box"><Search size={16} aria-hidden="true" />
              <input id="staff-q" type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, ID, designation, phone or email" /></div>
          </div>
          <button type="button" className="btn btn-gold" disabled={!canAdd} title={canAdd ? undefined : 'Select who you are working as first'} onClick={() => setModal({ type: 'add' })}>
            <UserPlus size={16} aria-hidden="true" /> Add Staff
          </button>
        </div>
        {rows.length === 0 ? (
          <EmptyState title={q ? 'No staff match your search' : 'No staff yet'}>{q ? 'Try a different search.' : 'Add the first staff member to start recording who does what.'}</EmptyState>
        ) : (
          <div className="table-wrap"><table>
            <thead><tr><th>Staff ID</th><th>Name</th><th>Employee ID</th><th>Designation</th><th>Phone</th><th>Status</th><th>Date Added</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>{p.id}</td><td>{p.fullName}</td><td>{show(p.employeeId)}</td><td>{show(p.designation)}</td><td>{show(p.phone)}</td>
                  <td><span className={`badge ${p.status === 'Active' ? 'ok' : 'muted'}`}>{p.status}</span></td>
                  <td>{fmtDateTime(p.dateAdded)}</td>
                  <td><div className="row actions-cell">
                    <button type="button" className="btn btn-sm" onClick={() => setModal({ type: 'view', person: p })} aria-label={`View ${p.fullName}`}><Eye size={14} aria-hidden="true" /> View</button>
                    <button type="button" className="btn btn-sm" disabled={!current} onClick={() => setModal({ type: 'edit', person: p })} aria-label={`Edit ${p.fullName}`}><Pencil size={14} aria-hidden="true" /> Edit</button>
                    <button type="button" className={`btn btn-sm ${p.status === 'Active' ? 'btn-danger' : ''}`} disabled={!current} onClick={() => setToggle(p)}>
                      <Power size={14} aria-hidden="true" /> {p.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>

      {modal?.type === 'add' && <Modal title="Add Staff" onClose={() => setModal(null)}><StaffForm onSubmit={save} onCancel={() => setModal(null)} submitLabel="Add Staff" busy={busy} /></Modal>}
      {modal?.type === 'edit' && <Modal title={`Edit ${modal.person.fullName}`} onClose={() => setModal(null)}><StaffForm initial={modal.person} onSubmit={save} onCancel={() => setModal(null)} busy={busy} /></Modal>}
      {modal?.type === 'view' && (
        <Modal title={modal.person.fullName} onClose={() => setModal(null)}>
          <dl className="kvs">
            {[['Staff ID', modal.person.id], ['Employee ID', show(modal.person.employeeId)], ['Designation', show(modal.person.designation)], ['Phone', show(modal.person.phone)], ['Email', show(modal.person.email)], ['Status', modal.person.status], ['Date added', fmtDateTime(modal.person.dateAdded)]]
              .map(([k, v]) => <div className="kv" key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="row modal-actions"><button type="button" className="btn" onClick={() => setModal(null)}>Close</button></div>
        </Modal>
      )}
      {toggle && (
        <ConfirmDialog
          title={toggle.status === 'Active' ? 'Deactivate staff' : 'Activate staff'}
          message={toggle.status === 'Active'
            ? `Deactivate ${toggle.fullName}? They will no longer appear under Working As. Their past records are kept.${toggle.id === current?.id ? ' You are currently working as this person and will need to select someone else.' : ''}`
            : `Activate ${toggle.fullName}?`}
          confirmLabel={toggle.status === 'Active' ? 'Deactivate' : 'Activate'} danger={toggle.status === 'Active'} busy={busy}
          onCancel={() => setToggle(null)} onConfirm={doToggle} />
      )}
    </div>
  );
}
