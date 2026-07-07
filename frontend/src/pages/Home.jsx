import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, Sprout, TrendingUp, CloudSun, ArrowRight, TestTubes } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

const Home = () => {
  const [user, setUser] = useState({ name: 'Farmer', email: '' });
  const { t } = useContext(LanguageContext);

  useEffect(() => {
    const savedUser = localStorage.getItem('xfarma-user');
    if (savedUser) setUser(JSON.parse(savedUser));
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t('greeting_morning');
    if (hour < 17) return t('greeting_afternoon');
    return t('greeting_evening');
  };

  const FeatureCard = ({ title, desc, icon: Icon, link, color }) => (
    <Link to={link} className="card" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: `${color}20`, color: color, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
        <Icon size={24} />
      </div>
      <h3 style={{ color: 'var(--text-main)', marginBottom: '0.5rem', fontSize: '1.25rem' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', flex: 1 }}>{desc}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: color, marginTop: '1.5rem', fontWeight: '500' }}>
        {t('home_try_now')} <ArrowRight size={16} />
      </div>
    </Link>
  );

  return (
    <div>
      {/* ── Welcome Banner ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.5rem' }}>
        <div style={{
          width: '52px', height: '52px', borderRadius: '14px',
          background: 'linear-gradient(135deg, #3FA34D, #2E7D32)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
          boxShadow: '0 4px 14px rgba(63,163,77,0.3)',
        }}>
          <span style={{ fontSize: '1.4rem' }}>🌾</span>
        </div>
        <div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.15rem' }}>
            {getGreeting()},
          </p>
          <h1 className="page-title" style={{ margin: 0, textTransform: 'capitalize' }}>
            {t('home_welcome')}, <span style={{
              background: 'linear-gradient(135deg, #3FA34D, #6EDC8C)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}>{user.name}</span> 👋
          </h1>
        </div>
      </div>

      <p className="page-subtitle">
        {t('home_subtitle')}
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
        <FeatureCard title={t('home_feat1_title')} desc={t('home_feat1_desc')} icon={Leaf}       link="/disease"    color="#3FA34D" />
        <FeatureCard title={t('home_feat2_title')} desc={t('home_feat2_desc')} icon={Sprout}     link="/fertilizer" color="#6EDC8C" />
        <FeatureCard title={t('home_feat3_title')} desc={t('home_feat3_desc')} icon={TrendingUp}  link="/market"    color="#4EA8DE" />
        <FeatureCard title={t('home_feat4_title')} desc={t('home_feat4_desc')} icon={CloudSun}   link="/weather"    color="#F2C94C" />
        <FeatureCard title={t('home_feat5_title')} desc={t('home_feat5_desc')} icon={TestTubes}  link="/soil"      color="#A78BFA" />
      </div>
    </div>
  );
};

export default Home;

