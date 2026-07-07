import { Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Leaf,
  Sprout,
  TrendingUp,
  CloudSun,
  TestTubes,
  PanelLeftClose,
  User,
  LogOut,
} from 'lucide-react';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Home from './pages/Home';
import DiseaseDetection from './pages/DiseaseDetection';
import FertilizerGuide from './pages/FertilizerGuide';
import MarketPrices from './pages/MarketPrices';
import Weather from './pages/Weather';
import SoilTesting from './pages/SoilTesting';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthContext } from './context/AuthContext';
import { LanguageContext } from './context/LanguageContext';
import LanguageSelector from './components/LanguageSelector';
import React, { useState, useEffect, useContext } from 'react';

/* ─────────────────────────── menu data ─────────────────────────── */
const navItemDefs = [
  { to: '/dashboard', icon: LayoutDashboard, key: 'sidebar_dashboard' },
  { to: '/disease',   icon: Leaf,            key: 'sidebar_disease' },
  { to: '/soil',      icon: TestTubes,        key: 'sidebar_soil' },
  { to: '/fertilizer',icon: Sprout,           key: 'sidebar_fertilizer' },
  { to: '/market',    icon: TrendingUp,       key: 'sidebar_market' },
  { to: '/weather',   icon: CloudSun,         key: 'sidebar_weather' },
];

/* ─────────────────────────── NavItem ───────────────────────────── */
function NavItem({ to, icon: Icon, label, mobile = false }) {
  const location = useLocation();
  const isActive = location.pathname === to;

  if (mobile) {
    return (
      <Link to={to} className={`mobile-nav-item ${isActive ? 'active' : ''}`}>
        <Icon size={22} />
        <span>{label}</span>
      </Link>
    );
  }

  return (
    <Link to={to} className={`nav-item ${isActive ? 'active' : ''}`}>
      <span className="nav-item-icon">
        <Icon size={20} />
      </span>
      <span className="nav-item-label">{label}</span>
      <span className="nav-tooltip">{label}</span>
    </Link>
  );
}

/* ─────────────────────────── Dashboard Layout ─────────────────── */
function DashboardLayout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useContext(AuthContext);
  const { t } = useContext(LanguageContext);

  const navItems = navItemDefs.map(item => ({ ...item, label: t(item.key) }));

  /* Persist sidebar preference */
  useEffect(() => {
    const saved = localStorage.getItem('xfarma-sidebar-collapsed');
    if (saved === 'true') setCollapsed(true);
  }, []);

  const navigate = useNavigate();

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      localStorage.setItem('xfarma-sidebar-collapsed', String(!prev));
      return !prev;
    });
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-container">
      {/* ──────── Desktop Sidebar ──────── */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
        {/* Logo → goes to landing page */}
        <Link to="/" className="sidebar-logo">
          <span className="sidebar-logo-icon">
            <Leaf size={18} />
          </span>
          <span className="sidebar-logo-text">
            XFarma<span className="highlight">AI</span>
          </span>
        </Link>

        <div className="sidebar-divider" />

        {/* Nav links */}
        <nav className="nav-links">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        {/* Footer – user badge + logout */}
        <div className="sidebar-footer">
          <div className="sidebar-divider" style={{ marginBottom: '0.75rem' }} />
          <div className="sidebar-user">
            <div className="sidebar-user-avatar" style={{ fontSize: '0.9rem', fontWeight: 700 }}>
              {user?.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name" style={{ textTransform: 'capitalize' }}>{user?.name}</span>
              <span className="sidebar-user-role" style={{ fontSize: '0.65rem' }}>{user?.email || t('sidebar_smart_farmer')}</span>
            </div>
          </div>
          {/* Logout button */}
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              marginTop: '0.6rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.6rem',
              width: '100%',
              padding: '0.6rem 1rem',
              background: 'rgba(255,80,80,0.06)',
              border: '1px solid rgba(255,80,80,0.12)',
              borderRadius: '10px',
              color: '#ff6b6b',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.25s ease',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,80,80,0.12)'}
            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,80,80,0.06)'}
          >
            <LogOut size={15} style={{ flexShrink: 0 }} />
            <span className="sidebar-user-name" style={{ color: '#ff6b6b', fontWeight: 600 }}>{t('sidebar_logout')}</span>
          </button>
        </div>

        {/* Collapse / expand toggle */}
        <button
          className="sidebar-toggle"
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <PanelLeftClose size={18} />
        </button>
      </aside>

      {/* ──────── Mobile Header ──────── */}
      <header className="mobile-header">
        <div className="logo" style={{ padding: 0, margin: 0, fontSize: '1.25rem' }}>
          <Leaf size={24} style={{ color: 'var(--primary-color)' }} />
          XFarma<span>AI</span>
        </div>
      </header>

      {/* ──────── Mobile Bottom Nav ──────── */}
      <nav className="mobile-nav">
        <NavItem to="/dashboard" icon={LayoutDashboard} label={t('mob_home')} mobile />
        <NavItem to="/disease"   icon={Leaf}            label={t('mob_scan')} mobile />
        <NavItem to="/soil"      icon={TestTubes}        label={t('mob_soil')} mobile />
        <NavItem to="/fertilizer"icon={Sprout}           label={t('mob_guides')} mobile />
        <NavItem to="/market"    icon={TrendingUp}       label={t('mob_market')} mobile />
        <NavItem to="/weather"   icon={CloudSun}         label={t('mob_weather')} mobile />
      </nav>

      {/* ──────── Main Content ──────── */}
      <main className="main-content animate-fade-in">
        {children}
      </main>
    </div>
  );
}

/* ─────────────────────────── App ───────────────────────────────── */
function App() {
  return (
    <Routes>
      {/* Landing page & Login – no sidebar */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />

      {/* Dashboard pages – with sidebar layout */}
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardLayout><Home /></DashboardLayout>} />
        <Route path="/disease" element={<DashboardLayout><DiseaseDetection /></DashboardLayout>} />
        <Route path="/soil" element={<DashboardLayout><SoilTesting /></DashboardLayout>} />
        <Route path="/fertilizer" element={<DashboardLayout><FertilizerGuide /></DashboardLayout>} />
        <Route path="/market" element={<DashboardLayout><MarketPrices /></DashboardLayout>} />
        <Route path="/weather" element={<DashboardLayout><Weather /></DashboardLayout>} />
      </Route>
    </Routes>
  );
}

export default App;
