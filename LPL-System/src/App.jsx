import { useCallback, useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, writeBatch } from 'firebase/firestore';
import {
  FiX, FiMenu, FiGrid, FiUser, FiBriefcase, FiDollarSign, FiTrendingUp, FiTrendingDown,
  FiPieChart, FiUpload, FiCheckSquare, FiList,
} from 'react-icons/fi';
import { db, isConfigured } from './firebase';
import StatusCards from './components/StatusCards.jsx';
import ProposalForm, { STEPS } from './components/ProposalForm.jsx';
import ProposalList from './components/ProposalList.jsx';
import ProposalModal from './components/ProposalModal.jsx';

const STEP_ICONS = [FiUser, FiBriefcase, FiDollarSign, FiTrendingUp, FiTrendingDown, FiPieChart, FiUpload, FiCheckSquare];

export default function App() {
  const [view, setView] = useState('dashboard'); // 'dashboard' | 'form' | 'list'
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [visit, setVisit] = useState(0);
  const [reference, setReference] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(isConfigured);
  const [online, setOnline] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [selected, setSelected] = useState(null);
  const [flashes, setFlashes] = useState([]);

  const notify = useCallback((type, text) => {
    const id = Math.random().toString(36).slice(2);
    setFlashes((f) => [...f, { id, type, text }]);
    setTimeout(() => setFlashes((f) => f.filter((x) => x.id !== id)), 5000);
  }, []);

  // Live dashboard data – counts + list both come from this one Firestore listener
  useEffect(() => {
    if (!isConfigured) return;
    const q = query(collection(db, 'lpl_proposals'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        setProposals(snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })));
        setLoading(false);
        setOnline(true);
        setLoadError('');
      },
      (err) => {
        console.error('LPL load error:', err);
        setLoading(false);
        setOnline(false);
        const hints = {
          'permission-denied': 'Firestore rules block reading. Open Firebase Console → Firestore Database → Rules, paste firestore.rules and Publish (do not paste the Storage rules there).',
          'failed-precondition': 'Firestore database is not created yet, or a required index is missing.',
          unavailable: 'Cannot reach Firebase. Check your internet connection.',
          'not-found': 'Firestore database not found. Create it in Firebase Console first.',
        };
        setLoadError(`${err.code || 'error'}: ${hints[err.code] || err.message}`);
      }
    );
  }, [notify]);

  const goStep = useCallback((i) => {
    setStep(i);
    setMaxStep((m) => Math.max(m, i));
  }, []);
  const resetSteps = useCallback(() => { setStep(0); setMaxStep(0); }, []);
  const openView = (v, i) => {
    setView(v);
    if (i !== undefined) { goStep(i); setVisit((n) => n + 1); }
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };
  const navLink = (key, active, Icon, label, onClick, disabled) => (
    <button key={key} type="button" className={`side-link ${active ? 'active' : ''}`} onClick={onClick}
      disabled={disabled} aria-current={active ? 'page' : undefined}>
      <Icon /> {label}
    </button>
  );
  const title = { dashboard: 'Dashboard', form: 'Loan Proposal', list: 'Submitted Proposals' }[view];

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete proposal ${p.proposalNumber} (${p.clientName})?\n\nThis cannot be undone.`)) return;
    try {
      // remove uploaded document chunks first, then the proposal itself
      const files = await getDocs(collection(db, 'lpl_proposals', p.id, 'files'));
      for (let i = 0; i < files.docs.length; i += 400) {
        const batch = writeBatch(db);
        files.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      await deleteDoc(doc(db, 'lpl_proposals', p.id));
      setSelected((cur) => (cur?.id === p.id ? null : cur));
      notify('success', `Proposal ${p.proposalNumber} deleted.`);
    } catch (err) {
      console.error('LPL delete error:', err);
      notify('error', `Delete failed (${err.code || 'error'}). ${err.code === 'permission-denied' ? 'Publish the updated firestore.rules in Firebase Console.' : err.message}`);
    }
  };

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="container">
          <button type="button" className="menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen}><FiMenu /></button>
          <div className="brand">
            <span className="brand-mark">LPL</span>
            <span className="brand-text"><strong>Loan Proposal Portal</strong></span>
          </div>
          <div className="top-status">
            
          </div>
          <button type="button" className="top-link" onClick={() => openView('dashboard')}>Dashboard</button>
        </div>
      </header>

      <div className="flash-wrap">
        {flashes.map((f) => (
          <div key={f.id} className={`flash ${f.type}`}>
            <span>{f.text}</span>
            <button onClick={() => setFlashes((x) => x.filter((i) => i.id !== f.id))} aria-label="Dismiss"><FiX /></button>
          </div>
        ))}
      </div>

      <div className="portal">
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
          <div className="side-title">Proposal Sections</div>
          {navLink('dash', view === 'dashboard', FiGrid, 'Dashboard', () => openView('dashboard'))}
          {STEPS.map(([k, name], i) => navLink(k, view === 'form' && step === i, STEP_ICONS[i], name, () => openView('form', i), i > maxStep))}
          {navLink('list', view === 'list', FiList, 'Submitted Proposals', () => openView('list'))}
          <p className="side-help">Complete each section before proceeding to Review &amp; Submit.</p>
        </aside>

        <main className="main">
          {!isConfigured && (
            <div className="notice setup-notice">
              Firebase is not configured. Copy <b>.env.example</b> to <b>.env</b>, fill in your Firebase keys and restart the dev server.
            </div>
          )}

          {isConfigured && loadError && (
            <div className="notice setup-notice" style={{ borderColor: 'rgba(248,113,113,.5)', color: 'var(--bad)' }}>
              <b>Not connected:</b> {loadError}
            </div>
          )}

          <div className="page-heading">
            <div>
              <h1>{title}</h1>
              <p>{view === 'form' ? `Reference: ${reference}` : 'Submit new loan proposals and track every submission in one place.'}</p>
            </div>
            {view === 'form'
              ? <span className="badge warn">Pending</span>
              : <button type="button" className="btn btn-gold" onClick={() => openView('form', step)}>+ New Proposal</button>}
          </div>

          {view === 'dashboard' && <StatusCards proposals={proposals} loading={loading} />}

          {/* form stays mounted so typed data survives menu switching */}
          <div className="form-column" hidden={view !== 'form'}>
            <ProposalForm notify={notify} step={step} maxStep={maxStep} onStep={goStep} onReset={resetSteps}
              onReference={setReference} visit={visit} />
          </div>

          {view !== 'form' && <ProposalList proposals={proposals} loading={loading} onView={setSelected} onDelete={handleDelete} />}
        </main>
      </div>

      {selected && <ProposalModal proposal={selected} onClose={() => setSelected(null)} onDelete={handleDelete} />}
    </div>
  );
}