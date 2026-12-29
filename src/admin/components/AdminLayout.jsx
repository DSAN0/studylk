import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const ADMIN_NAV_ITEMS = [
  { label: 'Dashboard',         icon: '📊', path: '/admin/dashboard',         exact: true },
  { label: 'Add Course',        icon: '➕', path: '/admin/courses/new',       highlight: true },
  { label: 'Start Course',      icon: '🚀', path: '/admin/start-course' },
  { label: 'Manage Tutors',     icon: '👨‍🏫', path: '/admin/tutors' },
  { label: 'Approved Students', icon: '✅', path: '/admin/approved-students' },
  { label: 'Daily Questions',   icon: '✏️', path: '/admin/daily-questions' },
  { label: 'Question Papers',   icon: '📝', path: '/admin/question-papers' },
  { label: 'Explore Resources', icon: '🌐', path: '/admin/explore-papers' },
]

const FONT_STACK = "'Noto Sans Sinhala', 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"

export default function AdminLayout({ children, maxWidth = 1280 }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  function isActive(item) {
    if (item.exact) {
      return location.pathname === '/admin' || location.pathname === '/admin/dashboard'
    }
    return location.pathname.startsWith(item.path)
  }

  function handleLogout() {
    localStorage.removeItem('adminAccessToken')
    localStorage.removeItem('adminRefreshToken')
    localStorage.removeItem('adminUser')
    navigate('/admin/login')
  }

  function go(path) {
    setMobileOpen(false)
    navigate(path)
  }

  const sidebarInner = (
    <div className="al-sb-inner">
      {/* Brand */}
      <div className="al-brand">
        <div className="al-brand-row" onClick={() => go('/admin/dashboard')}>
          <div className="al-brand-dot" />
          <span className="al-brand-name">
            Study<span>LK</span>
          </span>
          <span className="al-badge">Admin</span>
        </div>
      </div>

      {/* Links */}
      <nav className="al-nav" aria-label="Admin navigation">
        <div className="al-nav-label">Management</div>
        {ADMIN_NAV_ITEMS.map(item => {
          const active = isActive(item)
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => go(item.path)}
              className={`al-nav-btn ${active ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`}
            >
              <span className="al-nav-icon">{item.icon}</span>
              <span className="al-nav-text">{item.label}</span>
              {active && <span className="al-active-dot" />}
            </button>
          )
        })}
      </nav>

      {/* Footer Logout */}
      <div className="al-sb-footer">
        <button type="button" onClick={handleLogout} className="al-logout-btn">
          <span>🚪</span>
          <span>Logout</span>
        </button>
      </div>
    </div>
  )

  return (
    <>
      <style>{`
        .al-shell {
          display: flex;
          min-height: 100vh;
          padding-top: 68px;
          background: #F4F8F4;
          color: #1A3A1A;
          font-family: ${FONT_STACK};
        }

        /* Desktop Sidebar */
        .al-sidebar {
          width: 262px;
          min-width: 262px;
          background: #FFFFFF;
          border-right: 1.5px solid #DCE8DE;
          position: sticky;
          top: 68px;
          height: calc(100vh - 68px);
          flex-shrink: 0;
          z-index: 40;
        }
        .al-sb-inner {
          display: flex;
          flex-direction: column;
          height: 100%;
          padding: 18px 14px;
        }
        .al-brand {
          padding: 4px 8px 18px;
          border-bottom: 1.5px solid #EEF4EF;
          margin-bottom: 14px;
        }
        .al-brand-row {
          display: flex;
          align-items: center;
          gap: 9px;
          cursor: pointer;
        }
        .al-brand-dot {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          background: linear-gradient(135deg, #04AA6D, #2E7D32);
          box-shadow: 0 0 8px rgba(4,170,109,0.45);
        }
        .al-brand-name {
          font-family: 'Nunito', sans-serif;
          font-weight: 900;
          font-size: 1.3rem;
          color: #047857;
        }
        .al-brand-name span { color: #1A3A1A; }
        .al-badge {
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          background: #ECFDF5;
          color: #047857;
          border: 1px solid #A7F3D0;
          padding: 2px 8px;
          border-radius: 99px;
          margin-left: auto;
        }

        .al-nav {
          flex: 1;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .al-nav-label {
          font-size: 0.66rem;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #94A3B8;
          padding: 4px 10px 6px;
        }
        .al-nav-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          text-align: left;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid transparent;
          background: transparent;
          color: #334155;
          font-family: inherit;
          font-size: 0.87rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }
        .al-nav-btn:hover {
          background: #F0FAF2;
          color: #047857;
        }
        .al-nav-btn.highlight:not(.active) {
          background: #ECFDF5;
          border-color: #A7F3D0;
          color: #047857;
          font-weight: 700;
        }
        .al-nav-btn.highlight:not(.active):hover {
          background: #D1FAE5;
        }
        .al-nav-btn.active {
          background: linear-gradient(135deg, #04AA6D, #047857);
          color: #FFFFFF;
          font-weight: 700;
          box-shadow: 0 4px 12px rgba(4,170,109,0.28);
        }
        .al-nav-icon {
          width: 22px;
          text-align: center;
          font-size: 1rem;
          flex-shrink: 0;
        }
        .al-nav-text { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .al-active-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #FFFFFF;
          flex-shrink: 0;
        }

        .al-sb-footer {
          padding-top: 12px;
          border-top: 1.5px solid #EEF4EF;
          margin-top: 8px;
        }
        .al-logout-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1.5px solid #FEE2E2;
          background: #FFFBFB;
          color: #DC2626;
          font-family: inherit;
          font-size: 0.86rem;
          font-weight: 700;
          cursor: pointer;
          transition: background 0.15s;
        }
        .al-logout-btn:hover { background: #FEE2E2; }

        /* Content Area */
        .al-content {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
        }
        .al-mobile-bar {
          display: none;
          align-items: center;
          justify-content: space-between;
          padding: 10px 16px;
          background: #FFFFFF;
          border-bottom: 1.5px solid #DCE8DE;
          position: sticky;
          top: 68px;
          z-index: 35;
        }
        .al-mobile-menu-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #04AA6D;
          color: #FFFFFF;
          border: none;
          border-radius: 8px;
          padding: 7px 14px;
          font-size: 0.82rem;
          font-weight: 700;
          cursor: pointer;
          font-family: inherit;
        }
        .al-main-inner {
          width: 100%;
          margin: 0 auto;
          padding: 28px 28px 64px;
        }

        /* Mobile Drawer */
        .al-overlay {
          display: none;
          position: fixed;
          inset: 0;
          background: rgba(15,23,42,0.45);
          z-index: 120;
        }
        .al-drawer {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          bottom: 0;
          width: 276px;
          max-width: 85vw;
          background: #FFFFFF;
          z-index: 130;
          transform: translateX(-100%);
          transition: transform 0.22s ease;
          box-shadow: 6px 0 30px rgba(0,0,0,0.22);
        }

        @media (max-width: 960px) {
          .al-sidebar { display: none; }
          .al-mobile-bar { display: flex; }
          .al-overlay.open { display: block; }
          .al-drawer { display: block; }
          .al-drawer.open { transform: translateX(0); }
          .al-main-inner { padding: 20px 16px 56px; }
        }
      `}</style>

      <div className="al-shell">
        <aside className="al-sidebar">{sidebarInner}</aside>

        <div
          className={`al-overlay ${mobileOpen ? 'open' : ''}`}
          onClick={() => setMobileOpen(false)}
        />
        <aside className={`al-drawer ${mobileOpen ? 'open' : ''}`}>{sidebarInner}</aside>

        <div className="al-content">
          <div className="al-mobile-bar">
            <button
              type="button"
              className="al-mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
            >
              ☰ Menu
            </button>
            <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#047857' }}>
              StudyLK Admin
            </span>
          </div>

          <div className="al-main-inner" style={{ maxWidth }}>
            {children}
          </div>
        </div>
      </div>
    </>
  )
}
