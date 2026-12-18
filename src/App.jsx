import { useEffect, useRef, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db } from './firebase.js'
import Dashboard from './Dashboard.jsx'
import phoenix from './assets/phoenix.webp'
import './App.css'

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

const services = [
  ['Tax Solutions', 'Tax planning, returns and representation handled with precision.', 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5'],
  ['Audit & Assurance', 'Independent audits that build trust with stakeholders.', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['Accounting Services', 'Accurate books, statements and reporting you can rely on.', 'M6 3h12v18H6zM9 7h6M9 11h1M13 11h2M9 15h1M13 15h2M9 18h1M13 18h2'],
  ['Advisory & Compliance', 'Practical guidance to stay compliant and move forward.', 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 6.5M18 14.5a6.5 6.5 0 013.5 5.5'],
  ['AI & IS Enabled', 'Technology-driven workflows for faster, smarter audits.', 'M7 18a4 4 0 010-8 5.5 5.5 0 0110.5 1.5A3.3 3.3 0 0117 18z'],
  ['Global Opportunities', 'Connecting your business to international standards and markets.', 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18'],
]

const values = [
  ['Trust', 'Integrity and independence in every engagement.'],
  ['Compliance', 'Clear, current and fully accountable reporting.'],
  ['Innovation', 'AI and information systems that sharpen our insight.'],
  ['Growth', 'Advice that helps your business grow stronger.'],
]

const SHIELD = 'M100 8 L186 40 V108 C186 168 148 208 100 232 C52 208 14 168 14 108 V40 Z'

// Flat shield: outline and tick draw themselves again and again
function ShieldCheck() {
  return (
    <div className="shield-flat" aria-hidden="true">
      <svg viewBox="0 0 200 240">
        <path d={SHIELD} className="sh-fill" />
        <path d={SHIELD} className="sh-line" pathLength="1" />
        <path d="M64 122 L91 149 L139 90" className="sh-tick" pathLength="1" />
      </svg>
    </div>
  )
}

// Flat documents: sheets slide out one by one
function DocSheets() {
  return (
    <div className="docs-flat" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div className="sheet-flat" key={i} style={{ '--i': i }}>
          <span></span><span></span><span></span>
          {i === 3 && <em>✓</em>}
        </div>
      ))}
    </div>
  )
}

function App() {
  const [loginOpen, setLoginOpen] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)

  const [closing, setClosing] = useState(false)
  const closeTimer = useRef(null)

  // undefined = still checking, null = logged out, object = logged in (Firebase login + Firestore users/{uid})
  const [user, setUser] = useState(undefined)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [loginMsg, setLoginMsg] = useState('')
  const onLanding = user === null

  useEffect(() => onAuthStateChanged(auth, async (u) => {
    if (!u) return setUser(null)
    try {
      const snap = await getDoc(doc(db, 'users', u.uid))
      if (snap.exists() && snap.data().active) {
        setProblem('')
        return setUser({ uid: u.uid, email: u.email, ...snap.data() })
      }
      setProblem('This account has no access. Contact your administrator.')
    } catch {
      setProblem('Could not check your access. Try again.')
    }
    await signOut(auth)
  }), [])

  // Intro plays once per browser session, only on the landing page (click / Esc = skip)
  const seenIntro = () => { try { return sessionStorage.getItem('mx-intro') === '1' } catch { return false } }
  const [intro, setIntro] = useState(
    () => !seenIntro() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [introOut, setIntroOut] = useState(false)
  const introOn = intro && onLanding
  const endIntro = () => {
    try { sessionStorage.setItem('mx-intro', '1') } catch { /* ignore */ }
    setIntro(false)
  }
  const skipIntro = () => {
    setIntroOut(true)
    setTimeout(endIntro, 600)
  }
  useEffect(() => {
    if (!introOn) return
    document.body.style.overflow = 'hidden'
    const t1 = setTimeout(() => setIntroOut(true), 6200)
    const t2 = setTimeout(endIntro, 7100)
    const onKey = (e) => e.key === 'Escape' && skipIntro()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [introOn])

  const openLogin = () => {
    clearTimeout(closeTimer.current)
    setClosing(false)
    setLoginOpen(true)
    setMobileMenu(false)
  }

  // Popup exit animation mudinja apparam thaan remove aagum
  const closeLogin = () => {
    setClosing(true)
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => {
      setLoginOpen(false)
      setShowPassword(false)
      setClosing(false)
    }, 300)
  }

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  // Account has no access: show the message inside the login popup
  useEffect(() => {
    if (problem && onLanding) openLogin()
  }, [problem, onLanding])

  // Esc key-la close aagum; popup open-la page scroll aagaathu
  useEffect(() => {
    if (!loginOpen) return
    const onKey = (e) => e.key === 'Escape' && closeLogin()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [loginOpen])

  // Scroll-la sections 3D-ya ulle varum
  useEffect(() => {
    if (!onLanding || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const items = document.querySelectorAll('.section-heading, .value-list, .service-grid, .contact-section')
    const io = new IntersectionObserver(
      (list) => list.forEach((i) => i.isIntersecting && (i.target.classList.add('in'), io.unobserve(i.target))),
      { threshold: 0.12 }
    )
    items.forEach((el) => { el.classList.add('reveal'); io.observe(el) })
    return () => io.disconnect()
  }, [onLanding])

  const handleLogin = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    const email = form.elements.email.value.trim()
    const password = form.elements.password.value
    setLoginMsg('')
    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      setLoginOpen(false)
      setShowPassword(false)
      setClosing(false)
      window.scrollTo(0, 0)
    } catch {
      setLoginMsg('Email or password is wrong.')
    }
    setBusy(false)
  }

  const forgotPassword = async () => {
    const email = document.getElementById('email')?.value.trim()
    if (!email) return setLoginMsg('Type your email first.')
    await sendPasswordResetEmail(auth, email).catch(() => {})
    setLoginMsg('If the account exists, a reset email has been sent.')
  }

  const logout = () => {
    signOut(auth).catch(() => {})
    window.scrollTo(0, 0)
  }

  if (user === undefined) {
    return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#93a3bd' }}>Loading...</div>
  }
  if (user) return <Dashboard user={user} logo={phoenix} onLogout={logout} />

  return (
    <div className={introOn ? 'website intro-on' : 'website'}>
      {introOn && (
        <div className={introOut ? 'intro out' : 'intro'} onClick={skipIntro} role="presentation">
          <div className="intro-col">
            <p className="i-label">Registered Auditors &amp; Tax Agents</p>
            <div className="i-brand">
              <img src={phoenix} alt="" />
              <span><b>Matrix</b> Auditors &amp; Co</span>
            </div>
            <p className="i-tag">Insight today. A stronger tomorrow.</p>
            <ul className="i-pills">
              {['Audit', 'Tax', 'Accounting', 'Advisory', 'AI & IS enabled'].map((t, i) => (
                <li key={t} style={{ '--k': i }}>{t}</li>
              ))}
            </ul>
          </div>
          <span className="intro-skip">Skip</span>
        </div>
      )}

      <header className="navbar">
        <a href="#home" className="brand">
          <img src={phoenix} alt="Matrix Auditors logo" />
          <span className="brand-name">
            <strong>MATRIX</strong>
            <small>AUDITORS &amp; CO</small>
          </span>
        </a>

        <button
          className="menu-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
        >
          ☰
        </button>

        <nav className={mobileMenu ? 'nav-links open' : 'nav-links'}>
          <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
          <a href="#about" onClick={() => setMobileMenu(false)}>About Us</a>
          <a href="#services" onClick={() => setMobileMenu(false)}>Services</a>
          <a href="#contact" onClick={() => setMobileMenu(false)}>Contact Us</a>
        </nav>

        <button className="nav-login" onClick={openLogin}>
          Login <span>↗</span>
        </button>
      </header>

      <main>
        <section className="hero-poster" id="home">
          <p className="side-quote">&ldquo;Insight Today<br />A Stronger Tomorrow&rdquo;</p>
          <ul className="side-words">
            {['Audit', 'Tax', 'Accounting', 'Advisory', 'Compliance', 'Technology'].map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
          <div className="dots" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} style={{ '--x': `${(i * 37) % 100}%`, '--d': `${7 + (i % 5) * 2}s`, '--w': `${-(i * 1.3)}s`, '--s': `${2 + (i % 3)}px` }}></i>
            ))}
          </div>

          <div className="emblem" aria-hidden="true" style={{ '--img': `url(${phoenix})` }}>
            <div className="emblem-glow"></div>
            <div className="emblem-body">
              <img src={phoenix} alt="" />
              <div className="emblem-light"></div>
            </div>
          </div>

          <h1 className="brand-title" data-text="MATRIX">MATRIX</h1>
          <p className="brand-sub"><i></i>AUDITORS &amp; CO<i></i></p>
          <p className="brand-reg">Registered Auditors &amp; Tax Agents</p>

          <div className="hero-actions">
            <button className="primary-button" onClick={openLogin}>
              Enter Workspace <span>→</span>
            </button>
            <a className="secondary-button" href="#services">
              Explore Services <span>↓</span>
            </a>
          </div>

          <p className="value-line">
            <span>Trust</span><span>Compliance</span><span>Innovation</span><span>Growth</span>
          </p>
          <div className="floor" aria-hidden="true"></div>
        </section>

        <section className="about-section section" id="about">
          <div className="section-heading">
            <span className="section-label">WHO WE ARE</span>
            <h2>Insight today. <span>A stronger tomorrow.</span></h2>
            <p>
              Matrix Auditors &amp; Co are registered auditors and tax agents in
              Colombo. We bring audit, tax, accounting and advisory together
              with AI and information systems, so people, trust and
              opportunities add up to a stronger tomorrow.
            </p>
            <ShieldCheck />
          </div>

          <div className="value-list">
            {values.map(([title, text], i) => (
              <article key={title}>
                <span>0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="services-section section" id="services">
          <div className="section-heading">
            <span className="section-label">WHAT WE DO</span>
            <h2>Complete services. <span>One trusted partner.</span></h2>
            <p>Powered by AI &amp; IS for a smarter tomorrow.</p>
          </div>
          <DocSheets />

          <div className="service-grid six">
            {services.map(([title, text, d]) => (
              <article className="service-card" key={title}>
                <div className="service-icon"><Icon d={d} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="contact-section section" id="contact">
          <div>
            <span className="section-label">GET IN TOUCH</span>
            <h2>Your compliance <span>partner.</span></h2>
            <ul className="contact-list">
              <li>Hotline: 076 210 0777</li>
              <li>info@matrixauditors.lk</li>
              <li>Colombo, Sri Lanka</li>
              <li>www.matrixauditors.lk</li>
            </ul>
          </div>

          <button className="primary-button" onClick={openLogin}>
            Enter Workspace <span>→</span>
          </button>
        </section>
      </main>

      <footer className="footer">
        <span>MATRIX AUDITORS &amp; CO</span>
        <p>Trust · Compliance · Innovation · Growth</p>
        <small>
          © {new Date().getFullYear()} Matrix Auditors &amp; Co. All rights reserved.
        </small>
      </footer>

      {loginOpen ? (
        <div
          className={closing ? 'login-overlay closing' : 'login-overlay'}
          onClick={closeLogin}
        >
          <div className="login-3d-background" aria-hidden="true">
            <span className="aurora aurora-a"></span>
            <span className="aurora aurora-b"></span>
            <span className="aurora aurora-c"></span>
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} className="spark" style={{ '--x': `${(i * 53 + 7) % 100}%`, '--d': `${9 + (i % 5) * 2}s`, '--w': `${-(i * 1.7)}s` }}></i>
            ))}
          </div>

          <div
            className="login-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-title"
          >
            <button className="modal-close" onClick={closeLogin} aria-label="Close">
              ×
            </button>

            <span className="section-label">SECURE ACCESS</span>
            <h2 id="login-title">Welcome <span>Back.</span></h2>
            <p className="login-subtitle">
              Sign in to your Matrix workspace.
            </p>

            <form onSubmit={handleLogin}>
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email address"
                required
              />

              <label htmlFor="password">Password</label>
              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="show-password"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>

              <div className="login-options">
                <label className="remember-label">
                  <input type="checkbox" />
                  Remember me
                </label>

                <button
                  type="button"
                  className="forgot-button"
                  onClick={forgotPassword}
                >
                  Forgot password?
                </button>
              </div>

              <p className="login-error" role="alert">{loginMsg || problem}</p>

              <button type="submit" className="primary-button submit-button" disabled={busy}>
                {busy ? 'Please wait...' : 'Sign In'} <span>→</span>
              </button>
            </form>

            <p className="login-footer">
              MATRIX AUDITORS & CO
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default App