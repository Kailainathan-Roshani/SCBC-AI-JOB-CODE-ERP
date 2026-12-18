import { useEffect, useMemo, useState } from 'react'
import './Dashboard.css'
import { DIVISIONS as ERP_DIVISIONS } from './data/jobCodes.js'
import jobNames from './data/jobCodes.json'
import { JOB_LINKS } from './config.js'

// ============================================================
//  Real job codes: codes + divisions from data/jobCodes.js, names from data/jobCodes.json.
//  Link for each code comes from src/config.js (JOB_LINKS).
//  Link filled -> "Live" (opens in a new tab). No link -> "Coming Soon".
// ============================================================

// Short names like the design: "Corporate Legal" (not "Corporate Legal Division")
export const DIVISIONS = ERP_DIVISIONS.map(({ id, name }) => ({ id, name: name.replace(/\s*Division$/i, '') }))

const NAMES = Object.fromEntries(jobNames.map((j) => [j.code, j.name]))

// Quick Access links ('' = Coming Soon)
export const LINKS = {
  crp: JOB_LINKS.CRP || '',
  reports: '',
}

export const JOB_CODES = ERP_DIVISIONS.flatMap((d) =>
  d.codes.map((code) => ({ code, name: NAMES[code] || code, division: d.id, url: JOB_LINKS[code] || '' }))
)

// Recent activity is saved per user, in this browser only
const KEY = (uid) => `matrix-recent-activity-${uid || 'guest'}`
const loadRecent = (uid) => {
  try { return JSON.parse(localStorage.getItem(KEY(uid))) || [] } catch { return [] }
}
const saveRecent = (uid, list) => {
  try { localStorage.setItem(KEY(uid), JSON.stringify(list)) } catch { /* ignore */ }
}

const ago = (ts) => {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} hr ago`
  return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

const ICON = {
  bell: 'M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 003.4 0',
  logout: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M10 21v-4h4v4',
  report: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
  all: 'M4 7h16M4 12h16M4 17h16',
  legal: 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z',
  tax: 'M4 20L20 4M7 8a2 2 0 100-4 2 2 0 000 4zM17 20a2 2 0 100-4 2 2 0 000 4z',
  assurance: 'M6 3h12v18H6zM9 7h6M9 11h1M13 11h2M9 15h1M13 15h2',
  out: 'M7 17L17 7M8 7h9v9',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
}

// Count-up number
function Count({ to }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return }
    let raf, start
    const step = (t) => {
      start ??= t
      const k = Math.min(1, (t - start) / 900)
      setN(Math.round(to * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return n
}

export default function Dashboard({ user, logo, onLogout }) {
  const [recent, setRecent] = useState(() => loadRecent(user.uid))
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [, tick] = useState(0)

  // "x min ago" refresh
  useEffect(() => {
    const id = setInterval(() => tick((v) => v + 1), 60000)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(id)
  }, [toast])

  const isLive = (c) => Boolean(c.url && c.url.trim())
  const total = JOB_CODES.length
  const live = JOB_CODES.filter(isLive).length
  const soon = total - live

  const divisions = useMemo(
    () => DIVISIONS.map((d) => {
      const list = JOB_CODES.filter((c) => c.division === d.id)
      return { ...d, total: list.length, live: list.filter(isLive).length }
    }),
    []
  )
  const divName = (id) => DIVISIONS.find((d) => d.id === id)?.name ?? ''

  const shown = JOB_CODES.filter((c) => {
    if (filter !== 'all' && c.division !== filter) return false
    const q = query.trim().toLowerCase()
    return !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
  })

  const openCode = (c) => {
    if (!isLive(c)) {
      setToast(`${c.code}: Coming soon`)
      return
    }
    window.open(c.url, '_blank', 'noopener,noreferrer')
    const next = [{ code: c.code, name: c.name, at: Date.now() },
      ...recent.filter((r) => r.code !== c.code)].slice(0, 8)
    setRecent(next)
    saveRecent(user.uid, next)
  }

  const openLink = (url, label) => {
    if (!url) { setToast(`${label}: Coming soon`); return }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const displayName = user.name || user.email || 'User'
  const roleLabel = user.role === 'admin' ? 'Admin' : 'Staff Member'
  const initials = displayName.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const rise = (i) => ({ style: { '--n': i } })

  return (
    <div className="dash">
      {/* 1. Header */}
      <header className="dash-header">
        <div className="dash-who">
          <img src={logo} alt="Matrix Auditors" className="dash-logo" />
          <div className="dash-avatar" aria-hidden="true">{initials}</div>
          <div>
            <p className="dash-small">Welcome back,</p>
            <h1>{displayName}</h1>
            <p className="dash-meta">
              <span className="dash-role">{roleLabel}</span>
              <span>{today}</span>
            </p>
          </div>
        </div>
        <div className="dash-actions">
          <button className="dash-icon-btn" onClick={() => go('dash-recent')}
            aria-label={`Recent activity: ${recent.length}`}>
            <Icon d={ICON.bell} />
            {recent.length > 0 && <b className="dash-badge">{recent.length > 9 ? '9+' : recent.length}</b>}
          </button>
          <button className="dash-logout" onClick={onLogout}>
            <Icon d={ICON.logout} /> <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="dash-main">
        {/* 2. Summary cards */}
        <section className="dash-stats">
          <article className="dash-card stat rise" {...rise(0)}>
            <span className="stat-ico"><Icon d={ICON.grid} /></span>
            <p>Total Job Codes</p>
            <strong><Count to={total} /></strong>
          </article>
          <article className="dash-card stat live rise" {...rise(1)}>
            <span className="stat-ico"><Icon d={ICON.out} /></span>
            <p>Live Apps</p>
            <strong><Count to={live} /></strong>
            <small>Counted from the links in config.js</small>
          </article>
          <article className="dash-card stat soon rise" {...rise(2)}>
            <span className="stat-ico"><Icon d={ICON.clock} /></span>
            <p>Coming Soon</p>
            <strong><Count to={soon} /></strong>
            <small>Codes without a link yet</small>
          </article>
        </section>

        {/* 3. Quick access */}
        <section>
          <h2 className="dash-h">Quick Access</h2>
          <div className="dash-tiles">
            <button className="dash-card tile rise" {...rise(3)} onClick={() => go('dash-launcher')}>
              <span className="tile-ico"><Icon d={ICON.grid} /></span>
              <span><b>Job Codes Overview</b><em>All {total} job codes</em></span>
            </button>
            <button className="dash-card tile rise" {...rise(4)} onClick={() => openLink(LINKS.crp, 'Company Registration')}>
              <span className="tile-ico"><Icon d={ICON.building} /></span>
              <span><b>Company Registration</b><em>{LINKS.crp ? 'CRP · opens in a new tab' : 'Coming soon'}</em></span>
            </button>
            <button className="dash-card tile rise" {...rise(5)} onClick={() => openLink(LINKS.reports, 'Reports')}>
              <span className="tile-ico"><Icon d={ICON.report} /></span>
              <span><b>Reports</b><em>{LINKS.reports ? 'Opens in a new tab' : 'Coming soon'}</em></span>
            </button>
          </div>
        </section>

        {/* 4. Job code categories */}
        <section>
          <h2 className="dash-h">Job Code Categories</h2>
          <div className="dash-cats">
            {divisions.map((d, i) => (
              <button key={d.id} className="dash-card cat rise" {...rise(6 + i)}
                onClick={() => { setFilter(d.id); go('dash-launcher') }}>
                <span className="tile-ico"><Icon d={ICON[d.id]} /></span>
                <h3>{d.name}</h3>
                <p><b>{d.total}</b> codes · <b className="ok">{d.live}</b> live</p>
                <i className="bar"><s style={{ width: `${d.total ? (d.live / d.total) * 100 : 0}%` }}></s></i>
              </button>
            ))}
          </div>
        </section>

        {/* 5. Job code launcher */}
        <section id="dash-launcher">
          <div className="dash-row">
            <h2 className="dash-h">Job Code Launcher <span>{shown.length} / {total}</span></h2>
            <label className="dash-search">
              <Icon d={ICON.search} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search code or name" />
            </label>
          </div>
          <div className="dash-chips">
            <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All</button>
            {DIVISIONS.map((d) => (
              <button key={d.id} className={filter === d.id ? 'on' : ''} onClick={() => setFilter(d.id)}>{d.name}</button>
            ))}
          </div>
          <div className="dash-codes">
            {shown.map((c) => (
              <button key={c.code} className={isLive(c) ? 'code live' : 'code soon'} onClick={() => openCode(c)}>
                <span className="code-top">
                  <b>{c.code}</b>
                  <em>{isLive(c) ? 'Live' : 'Coming Soon'}</em>
                </span>
                <span className="code-name">{c.name}</span>
                <span className="code-div">{divName(c.division)}</span>
              </button>
            ))}
            {shown.length === 0 && <p className="dash-empty">No job codes match your search.</p>}
          </div>
        </section>

        {/* 6. Recent activity */}
        <section id="dash-recent">
          <h2 className="dash-h">Recent Activity</h2>
          <div className="dash-card recent">
            {recent.length === 0 ? (
              <p className="dash-empty">You have not opened any job codes yet.</p>
            ) : (
              <ul>
                {recent.map((r) => (
                  <li key={r.code}>
                    <span className="tile-ico sm"><Icon d={ICON.out} /></span>
                    <span><b>{r.code}</b> {r.name}</span>
                    <time>{ago(r.at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      {toast && <div className="dash-toast" role="status">{toast}</div>}
    </div>
  )
}