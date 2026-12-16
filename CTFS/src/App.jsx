import { useMemo, useState, useEffect, useCallback } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { addDoc, collection, deleteDoc, doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore';
import { Activity, ArrowUpRight, BadgeCheck, CalendarDays, ChartNoAxesCombined, Check, ChevronLeft, ChevronRight, Circle, CircleAlert, CircleCheck, Download, FileText, Inbox, Landmark, LayoutDashboard, Menu, PartyPopper, Pencil, Plus, Search, Sheet, Trash2, TrendingDown, TrendingUp, TriangleAlert, Users, UsersRound, WalletCards, X } from 'lucide-react';
import { db, firebaseConfigured } from './firebase.js';
import { modules } from './moduleConfig.js';

const icons = { Activity, ArrowUpRight, BadgeCheck, CalendarDays, ChartNoAxesCombined, Check, ChevronLeft, ChevronRight, Circle, CircleAlert, CircleCheck, Download, FileText, Inbox, Landmark, LayoutDashboard, Menu, PartyPopper, Pencil, Plus, Search, Sheet, Trash2, TrendingDown, TrendingUp, TriangleAlert, Users, UsersRound, WalletCards, X };
const iconFor = (name, props = {}) => {
  const Icon = icons[name] || Circle;
  return <Icon size={18} strokeWidth={1.8} {...props} />;
};
const money = (value) => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(Number(value) || 0);
const niceDate = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const labelize = (value) => value.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function useCollection(collectionName) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!db) { setLoading(false); return undefined; }
    const ref = collection(db, collectionName);
    return onSnapshot(ref, (snapshot) => {
      setRecords(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })).sort((a, b) => (b.updatedAt?.seconds || b.createdAt?.seconds || 0) - (a.updatedAt?.seconds || a.createdAt?.seconds || 0)));
      setLoading(false);
      setError('');
    }, (reason) => {
      setError(reason.message || 'Unable to load records. Check Firestore access and configuration.');
      setLoading(false);
    });
  }, [collectionName]);
  return { records, loading, error };
}

function App() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => setToast(null), 4200);
  }, []);
  useEffect(() => setSidebarOpen(false), [location.pathname]);
  const pageTitle = location.pathname === '/' ? 'Dashboard' : modules.find(({ id }) => location.pathname === `/${id}`)?.title || 'Report management';

  return <div className="app-shell">
    <header className="topbar">
      <div className="topbar-inner">
        <button className="menu-btn" aria-label="Toggle navigation" onClick={() => setSidebarOpen((open) => !open)}>{iconFor('Menu')}</button>
        <NavLink to="/" className="brand"><span className="brand-mark">C</span><span className="brand-text"><strong>CTFS</strong><small>ASSOCIATION MANAGEMENT</small></span></NavLink>
        <div className="topbar-context"><span className="context-dot" /> Operations workspace <span className="context-separator">/</span> <b>{pageTitle}</b></div>
        <div className="topbar-user"><span className="avatar">CT</span><span><b>Management</b><small>Workspace</small></span></div>
      </div>
    </header>
    {!firebaseConfigured && <div className="config-banner"><span>{iconFor('TriangleAlert')} Firebase is not configured.</span> Add your Firebase web app values to <b>.env.local</b> to connect this workspace to Firestore.</div>}
    <div className="portal">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="side-title">Workspace</div>
        <NavLink to="/" end className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>{iconFor('LayoutDashboard')}<span>Dashboard</span></NavLink>
        <div className="sidebar-label">Management modules</div>
        {modules.map((item) => <NavLink key={item.id} to={`/${item.id}`} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
          {iconFor(item.icon)}<span>{item.short}</span><small>{item.number}</small>
        </NavLink>)}
        <div className="sidebar-label">Insights</div>
        <NavLink to="/reports" className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>{iconFor('ChartNoAxesCombined')}<span>Reports & exports</span><small>08</small></NavLink>
        <div className="sidebar-footer"><div className="status-indicator"><span className={firebaseConfigured ? 'online' : ''} />{firebaseConfigured ? 'Firestore connected' : 'Setup required'}</div><small>CTFS management suite · v1.0</small></div>
      </aside>
      <main className="main"><Routes>
        <Route path="/" element={<Dashboard showToast={showToast} />} />
        {modules.map((module) => <Route key={module.id} path={`/${module.id}`} element={<ModulePage module={module} showToast={showToast} />} />)}
        <Route path="/reports" element={<ReportsPage showToast={showToast} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></main>
    </div>
    <footer className="app-footer"><span>CTFS <i>·</i> Association, Society & Committee Management System</span><span>Secure operations · Live data</span></footer>
    {toast && <div className={`toast ${toast.type}`} role="status">{iconFor(toast.type === 'error' ? 'CircleAlert' : 'CircleCheck')}<span>{toast.message}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}>×</button></div>}
  </div>;
}

function PageHeading({ eyebrow, title, description, actions }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{actions && <div className="heading-actions">{actions}</div>}</div>;
}

function Dashboard() {
  const associationsData = useCollection('associations');
  const membersData = useCollection('members');
  const committeesData = useCollection('committees');
  const membershipsData = useCollection('memberships');
  const meetingsData = useCollection('meetings');
  const eventsData = useCollection('events');
  const transactionsData = useCollection('transactions');
  const data = { associations: associationsData, members: membersData, committees: committeesData, memberships: membershipsData, meetings: meetingsData, events: eventsData, transactions: transactionsData };
  const loading = Object.values(data).some((item) => item.loading);
  const failed = Object.values(data).find((item) => item.error)?.error;
  const associations = data.associations.records;
  const members = data.members.records;
  const committees = data.committees.records;
  const meetings = data.meetings.records;
  const memberships = data.memberships.records;
  const transactions = data.transactions.records;
  const today = new Date().toISOString().slice(0, 10);
  const allUpcoming = meetings.filter((item) => item.meetingDate >= today && item.status !== 'Cancelled').sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));
  const upcoming = allUpcoming.slice(0, 4);
  const income = transactions.filter((item) => item.type === 'Income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expenses = transactions.filter((item) => item.type === 'Expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const activeMemberships = memberships.length ? memberships.filter((item) => ['Active', 'Renewed'].includes(item.status)).length : members.filter((item) => item.membershipStatus === 'Active').length;
  const activity = useMemo(() => Object.entries(data).flatMap(([collectionName, result]) => result.records.map((record) => ({ ...record, collectionName }))).sort((a, b) => (b.updatedAt?.seconds || b.createdAt?.seconds || 0) - (a.updatedAt?.seconds || a.createdAt?.seconds || 0)).slice(0, 5), [associationsData.records, membersData.records, committeesData.records, membershipsData.records, meetingsData.records, eventsData.records, transactionsData.records]);
  const memberStatus = ['Active', 'Pending', 'Expired'].map((status) => ({ status, count: memberships.length ? memberships.filter((m) => m.status === status || (status === 'Active' && m.status === 'Renewed')).length : members.filter((m) => m.membershipStatus === status).length }));
  const monthTransactions = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(); date.setMonth(date.getMonth() - (5 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const sum = (type) => transactions.filter((record) => record.date?.startsWith(key) && record.type === type).reduce((total, record) => total + Number(record.amount || 0), 0);
    return { label: date.toLocaleDateString(undefined, { month: 'short' }), income: sum('Income'), expense: sum('Expense') };
  });
  const maxFinancial = Math.max(1, ...monthTransactions.flatMap(({ income: i, expense: e }) => [i, e]));
  const stats = [
    { label: 'Total associations', value: associations.length, icon: 'Landmark', tint: 'gold', note: 'Registered organizations' },
    { label: 'Total members', value: members.length, icon: 'UsersRound', tint: 'cyan', note: `${activeMemberships} active memberships` },
    { label: 'Active committees', value: committees.filter((item) => item.status === 'Active').length, icon: 'Users', tint: 'green', note: 'Currently serving' },
    { label: 'Upcoming meetings', value: allUpcoming.length, icon: 'CalendarDays', tint: 'purple', note: 'Scheduled ahead' },
    { label: 'Total income', value: money(income), icon: 'TrendingUp', tint: 'green', note: 'Recorded transactions' },
    { label: 'Total expenses', value: money(expenses), icon: 'TrendingDown', tint: 'red', note: 'Recorded transactions' },
  ];
  return <>
    <PageHeading eyebrow="Overview / Executive dashboard" title="Good day, team." description="A live overview of your associations, people, governance, and finances." actions={<span className="live-badge"><span /> Live data</span>} />
    {failed && <div className="inline-error">{iconFor('CircleAlert')} {failed}</div>}
    <div className="stats-grid">{stats.map((item) => <article className="stat-card glass" key={item.label}><div className={`stat-icon ${item.tint}`}>{iconFor(item.icon)}</div><div className="stat-label">{item.label}</div><div className="stat-value">{loading ? '—' : item.value}</div><div className="stat-note">{item.note}</div><span className="stat-accent" /></article>)}</div>
    <div className="dashboard-grid">
      <section className="panel glass financial-panel"><div className="panel-heading"><div><div className="eyebrow">Financial overview</div><h2>Cash flow</h2></div><div className="chart-legend"><span><i className="legend-income" /> Income</span><span><i className="legend-expense" /> Expenses</span></div></div>
        <div className="flow-chart" aria-label="Income and expenses over the past six months">{monthTransactions.map((month) => <div className="chart-column" key={month.label}><div className="column-bars"><div className="chart-bar income" style={{ height: `${Math.max(3, month.income / maxFinancial * 100)}%` }} title={`Income ${money(month.income)}`} /><div className="chart-bar expense" style={{ height: `${Math.max(3, month.expense / maxFinancial * 100)}%` }} title={`Expenses ${money(month.expense)}`} /></div><small>{month.label}</small></div>)}</div>
        <div className="balance-strip"><span>Net balance</span><strong>{money(income - expenses)}</strong><small>Based on recorded income and expense entries</small></div>
      </section>
      <section className="panel glass membership-panel"><div className="panel-heading"><div><div className="eyebrow">Membership overview</div><h2>Member standing</h2></div>{iconFor('UsersRound', { className: 'heading-icon' })}</div>
        <div className="membership-total"><strong>{members.length}</strong><span>total members</span></div>
        <div className="member-bars">{memberStatus.map((row) => <div className="member-status-row" key={row.status}><div><span>{row.status}</span><b>{row.count}</b></div><div className="progress"><div className={row.status.toLowerCase()} style={{ width: `${members.length ? Math.min(100, row.count / members.length * 100) : 0}%` }} /></div></div>)}</div>
        <NavLink to="/memberships" className="text-link">View membership records {iconFor('ArrowUpRight', { size: 15 })}</NavLink>
      </section>
      <section className="panel glass meetings-panel"><div className="panel-heading"><div><div className="eyebrow">On the calendar</div><h2>Upcoming meetings</h2></div><NavLink to="/meetings" className="text-link">All meetings {iconFor('ArrowUpRight', { size: 15 })}</NavLink></div>
        {upcoming.length ? <div className="meeting-list">{upcoming.map((meeting) => <div className="meeting-item" key={meeting.id}><div className="meeting-date"><b>{meeting.meetingDate?.slice(8) || '--'}</b><small>{meeting.meetingDate ? new Date(`${meeting.meetingDate}T00:00:00`).toLocaleDateString(undefined, { month: 'short' }) : 'TBD'}</small></div><div className="meeting-info"><strong>{meeting.title}</strong><small>{meeting.meetingTime || 'Time TBD'} · {meeting.location || 'Location TBD'}</small></div><span className="badge cyan">{meeting.status || 'Scheduled'}</span></div>)}</div> : <EmptyState text={loading ? 'Loading scheduled meetings…' : 'No upcoming meetings recorded.'} />}
      </section>
      <section className="panel glass activity-panel"><div className="panel-heading"><div><div className="eyebrow">Workspace pulse</div><h2>Recent activity</h2></div>{iconFor('Activity', { className: 'heading-icon' })}</div>
        {activity.length ? <div className="activity-list">{activity.map((item, index) => { const module = modules.find((entry) => entry.id === item.collectionName); const title = item.name || item.fullName || item.title || item.description || item.memberName || 'Record updated'; return <div className="activity-item" key={`${item.collectionName}-${item.id}`}><span className={`activity-icon activity-${index % 4}`}>{iconFor(module?.icon || 'Circle')}</span><div><strong>{title}</strong><small>{module?.short || item.collectionName} · {item.updatedAt?.seconds ? new Date(item.updatedAt.seconds * 1000).toLocaleDateString() : 'Recently added'}</small></div></div>; })}</div> : <EmptyState text={loading ? 'Loading workspace activity…' : 'Your new records will appear here.'} />}
      </section>
    </div>
  </>;
}

function EmptyState({ text }) { return <div className="empty-state">{iconFor('Inbox')}<span>{text}</span></div>; }

function ModulePage({ module, showToast }) {
  const { records, loading, error } = useCollection(module.id);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All statuses');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const pageSize = 8;
  const filtered = records.filter((record) => {
    const matchesSearch = !search || module.searchFields.some((field) => String(record[field] ?? '').toLowerCase().includes(search.toLowerCase()));
    const status = module.statusField ? record[module.statusField] : '';
    return matchesSearch && (statusFilter === 'All statuses' || status === statusFilter);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const statuses = module.statusField ? ['All statuses', ...new Set(records.map((record) => record[module.statusField]).filter(Boolean))] : [];
  useEffect(() => setPage(1), [search, statusFilter]);
  useEffect(() => { if (page > pageCount) setPage(pageCount); }, [page, pageCount]);

  const saveRecord = async (event) => {
    event.preventDefault();
    if (!db) { showToast('Add Firebase configuration before saving records.', 'error'); return; }
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(module.fields.map(({ name, type }) => {
      const value = new FormData(form).get(name);
      return [name, type === 'number' ? Number(value) : String(value ?? '').trim()];
    }));
    try {
      setSaving(true);
      if (editing?.id) await updateDoc(doc(db, module.id, editing.id), { ...values, updatedAt: serverTimestamp() });
      else await addDoc(collection(db, module.id), { ...values, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      showToast(editing?.id ? 'Record updated successfully.' : 'Record added successfully.');
      setEditing(null);
    } catch (reason) { showToast(reason.message || 'Unable to save this record.', 'error'); }
    finally { setSaving(false); }
  };
  const removeRecord = async (record) => {
    const display = record.name || record.fullName || record.title || record.description || record.memberName || 'this record';
    if (!window.confirm(`Delete “${display}”? This action cannot be undone.`)) return;
    try { await deleteDoc(doc(db, module.id, record.id)); showToast('Record deleted.'); }
    catch (reason) { showToast(reason.message || 'Unable to delete this record.', 'error'); }
  };
  const exportCsv = () => {
    const rows = [module.columns, ...filtered.map((record) => module.columns.map((key) => record[key] ?? ''))];
    const content = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' })); link.download = `${module.id}-records.csv`; link.click(); URL.revokeObjectURL(link.href);
  };
  return <>
    <PageHeading eyebrow={`Module ${module.number} / Management`} title={module.title} description={module.description} actions={<button className="btn btn-primary" onClick={() => setEditing({})}>{iconFor('Plus')} Add record</button>} />
    {error && <div className="inline-error">{iconFor('CircleAlert')} {error}</div>}
    <section className="panel glass records-panel"><div className="records-toolbar"><div className="records-meta"><span className="record-count">{filtered.length}</span><span>records in this module</span></div><div className="toolbar-controls"><label className="search-box">{iconFor('Search')}<input aria-label="Search records" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${module.short.toLowerCase()}…`} /></label>{statuses.length > 1 && <select aria-label="Filter by status" className="filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select>}<button className="btn btn-quiet" onClick={exportCsv}>{iconFor('Download')} Export CSV</button></div></div>
      <div className="table-wrap"><table><thead><tr>{module.columns.map((column) => <th key={column}>{labelize(column)}</th>)}<th className="actions-heading">Actions</th></tr></thead><tbody>
        {loading ? <tr><td className="table-empty" colSpan={module.columns.length + 1}>Loading records from Firestore…</td></tr> : visible.length ? visible.map((record) => <tr key={record.id}>{module.columns.map((column) => <td key={column}>{renderValue(column, record[column])}</td>)}<td><div className="row-actions"><button className="icon-btn" title="Edit record" aria-label="Edit record" onClick={() => setEditing(record)}>{iconFor('Pencil')}</button><button className="icon-btn danger" title="Delete record" aria-label="Delete record" onClick={() => removeRecord(record)}>{iconFor('Trash2')}</button></div></td></tr>) : <tr><td className="table-empty" colSpan={module.columns.length + 1}><EmptyState text={search || statusFilter !== 'All statuses' ? 'No records match these filters.' : 'No records yet. Add your first record to get started.'} /></td></tr>}
      </tbody></table></div>
      <div className="table-footer"><span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span><div className="pager"><button className="pager-btn" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>{iconFor('ChevronLeft')}</button><span>Page {page} of {pageCount}</span><button className="pager-btn" disabled={page >= pageCount} onClick={() => setPage((current) => current + 1)}>{iconFor('ChevronRight')}</button></div></div>
    </section>
    {editing && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}><section className="modal-card glass" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="modal-heading"><div><div className="eyebrow">{module.short} / Record details</div><h2 id="form-title">{editing.id ? 'Edit record' : 'Add new record'}</h2></div><button className="icon-btn" aria-label="Close form" onClick={() => setEditing(null)}>{iconFor('X')}</button></div>
      <form onSubmit={saveRecord}><div className="form-grid">{module.fields.map((field) => <Field key={field.name} field={field} value={editing[field.name] ?? ''} />)}</div><div className="modal-actions"><button type="button" className="btn btn-quiet" onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : <>{iconFor('Check')} Save record</>}</button></div></form>
    </section></div>}
  </>;
}

function Field({ field, value }) {
  const id = `field-${field.name}`;
  const common = { id, name: field.name, required: Boolean(field.required), defaultValue: value, placeholder: field.placeholder || `Enter ${field.label.toLowerCase()}` };
  return <label className={`field ${field.type === 'textarea' ? 'field-wide' : ''}`} htmlFor={id}><span>{field.label}{field.required && <i> *</i>}</span>
    {field.type === 'textarea' ? <textarea {...common} rows="3" /> : field.type === 'select' ? <select {...common}><option value="">Select {field.label.toLowerCase()}</option>{field.options.map((option) => <option key={option} value={option}>{option}</option>)}</select> : <input {...common} type={field.type || 'text'} min={field.min} step={field.type === 'number' ? '0.01' : undefined} />}
  </label>;
}
function renderValue(key, value) {
  if (value === undefined || value === null || value === '') return <span className="muted">—</span>;
  if (['status', 'membershipStatus'].includes(key)) return <span className={`badge ${/active|completed|renewed|income/i.test(value) ? 'ok' : /expired|cancelled|suspended/i.test(value) ? 'bad' : 'warn'}`}>{value}</span>;
  if (key === 'amount' || key === 'fee') return money(value);
  if (key.toLowerCase().includes('date')) return niceDate(value);
  if (typeof value === 'string' && value.length > 52) return `${value.slice(0, 52)}…`;
  return String(value);
}

function ReportsPage({ showToast }) {
  const [selected, setSelected] = useState(modules[0].id);
  const { records, loading, error } = useCollection(selected);
  const [exporting, setExporting] = useState(false);
  const chosenModule = modules.find((item) => item.id === selected);
  const preparedRows = () => records.map((record) => Object.fromEntries(chosenModule.columns.map((key) => [labelize(key), record[key] ?? ''])));
  const exportExcel = async () => {
    try { setExporting(true); const XLSX = await import('xlsx'); const sheet = XLSX.utils.json_to_sheet(preparedRows()); const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, chosenModule.short.slice(0, 31)); XLSX.writeFile(book, `ctfs-${selected}-report.xlsx`); showToast('Excel report exported.'); }
    catch (reason) { showToast(reason.message || 'Excel export failed.', 'error'); }
    finally { setExporting(false); }
  };
  const exportPdf = async () => {
    try { setExporting(true); const [{ default: jsPDF }, autoTableModule] = await Promise.all([import('jspdf'), import('jspdf-autotable')]); const autoTable = autoTableModule.default; const pdf = new jsPDF({ orientation: chosenModule.columns.length > 5 ? 'landscape' : 'portrait' }); pdf.setFontSize(18); pdf.text('CTFS Management Report', 14, 18); pdf.setFontSize(10); pdf.text(`${chosenModule.title} · Generated ${new Date().toLocaleDateString()}`, 14, 25); autoTable(pdf, { head: [chosenModule.columns.map(labelize)], body: records.map((row) => chosenModule.columns.map((key) => String(row[key] ?? ''))), startY: 32, styles: { fontSize: 8, cellPadding: 2.5 }, headStyles: { fillColor: [17, 24, 39] } }); pdf.save(`ctfs-${selected}-report.pdf`); showToast('PDF report exported.'); }
    catch (reason) { showToast(reason.message || 'PDF export failed.', 'error'); }
    finally { setExporting(false); }
  };
  return <>
    <PageHeading eyebrow="Module 08 / Reporting" title="Reports & exports" description="Build downloadable reports from your current Firestore records." />
    {error && <div className="inline-error">{iconFor('CircleAlert')} {error}</div>}
    <section className="report-layout"><div className="panel glass report-builder"><div className="eyebrow">Report builder</div><h2>Choose a data set</h2><p>Select a module to preview its records and export a PDF or Excel workbook.</p><label className="field" htmlFor="report-module"><span>Report type</span><select id="report-module" value={selected} onChange={(event) => setSelected(event.target.value)}>{modules.map((item) => <option value={item.id} key={item.id}>{item.number} · {item.title}</option>)}</select></label><div className="report-summary"><div><span>Selected records</span><b>{loading ? '…' : records.length}</b></div><div><span>Included fields</span><b>{chosenModule.columns.length}</b></div><div><span>Source</span><b>Firestore</b></div></div><div className="report-actions"><button className="btn btn-primary" onClick={exportPdf} disabled={loading || exporting}>{iconFor('FileText')} Export PDF</button><button className="btn btn-secondary" onClick={exportExcel} disabled={loading || exporting}>{iconFor('Sheet')} Export Excel</button></div><small className="report-note">Exports contain the live records currently stored in your Firebase project. Empty collections produce an empty report.</small></div>
      <div className="panel glass report-preview"><div className="panel-heading"><div><div className="eyebrow">Live preview</div><h2>{chosenModule.short}</h2></div><span className="live-badge"><span /> {loading ? 'Syncing' : 'Synced'}</span></div>{records.length ? <div className="preview-rows">{records.slice(0, 6).map((record) => <div className="preview-row" key={record.id}><span>{iconFor(chosenModule.icon)}</span><div><b>{record.name || record.fullName || record.title || record.description || record.memberName || 'Record'}</b><small>{chosenModule.columns.slice(1, 3).map((key) => record[key]).filter(Boolean).join(' · ') || chosenModule.title}</small></div></div>)}</div> : <EmptyState text={loading ? 'Loading Firestore records…' : 'No records available for this report yet.'} />}</div></section>
    <section className="panel glass report-catalog"><div className="eyebrow">Available reports</div><h2>Connected reporting sources</h2><div className="catalog-grid">{modules.map((item) => <button key={item.id} className={`catalog-item ${selected === item.id ? 'selected' : ''}`} onClick={() => setSelected(item.id)}>{iconFor(item.icon)}<span><b>{item.short}</b><small>{item.columns.length} report fields</small></span>{iconFor('ArrowUpRight', { size: 15 })}</button>)}</div></section>
  </>;
}

export default App;
