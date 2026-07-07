import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  CloudRain, Sun, Droplets, Wind, Thermometer, Eye,
  RefreshCw, Leaf, MapPin, Search, Clock, AlertTriangle,
  CloudSun, Gauge, ChevronDown
} from 'lucide-react';

// ── Config ────────────────────────────────────────────────────────────────
const API_BASE = 'http://localhost:5000';
const REFRESH_INTERVAL = 600000; // 10 minutes in ms
const OWM_ICON = (code) => `https://openweathermap.org/img/wn/${code}@2x.png`;

// ── Crop list for selector ────────────────────────────────────────────────
const CROP_OPTIONS = [
  '', 'wheat', 'rice', 'tomato', 'potato', 'cotton',
  'maize', 'mustard', 'sugarcane', 'onion', 'chili'
];

// ── AQI color scale ───────────────────────────────────────────────────────
const AQI_CONFIG = {
  1: { label: 'Good',      color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  emoji: '🟢' },
  2: { label: 'Fair',      color: '#84cc16', bg: 'rgba(132,204,22,0.12)', emoji: '🟡' },
  3: { label: 'Moderate',  color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', emoji: '🟠' },
  4: { label: 'Poor',      color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  emoji: '🔴' },
  5: { label: 'Very Poor', color: '#7c3aed', bg: 'rgba(124,58,237,0.12)', emoji: '🟣' },
};

const LEVEL_COLORS = {
  safe:    { color: 'var(--alert-safe)',   bg: 'rgba(131,170,70,0.10)',  border: 'var(--alert-safe)' },
  warning: { color: 'var(--alert-medium)', bg: 'rgba(153,171,90,0.10)', border: 'var(--alert-medium)' },
  danger:  { color: 'var(--alert-high)',   bg: 'rgba(163,78,78,0.10)',  border: 'var(--alert-high)' },
};

const RISK_LEVEL_COLORS = {
  low:    { color: 'var(--alert-safe)',   bg: 'rgba(131,170,70,0.12)' },
  medium: { color: 'var(--alert-medium)', bg: 'rgba(153,171,90,0.12)' },
  high:   { color: 'var(--alert-high)',   bg: 'rgba(163,78,78,0.12)' },
};

// ── Hero gradient based on condition ──────────────────────────────────────
const conditionGrad = (cond) => {
  const c = (cond || '').toLowerCase();
  
  if (c.includes('rain') || c.includes('drizzle'))
    return 'linear-gradient(135deg, #161B22 0%, #0D1117 100%)'; 
  if (c.includes('thunder'))
    return 'linear-gradient(135deg, #0D1117 0%, #161B22 100%)';
  if (c.includes('cloud'))
    return 'linear-gradient(135deg, #2A2F36 0%, #0D1117 100%)';
  if (c.includes('snow'))
    return 'linear-gradient(135deg, #2A2F36 0%, #161B22 100%)';
  if (c.includes('mist') || c.includes('haze') || c.includes('fog'))
    return 'linear-gradient(135deg, #161B22 0%, #2A2F36 100%)';
  
  // Clear default
  return 'linear-gradient(135deg, #161B22 0%, #0D1117 100%)';
};

// ══════════════════════════════════════════════════════════════════════════
// COMPONENT
// ══════════════════════════════════════════════════════════════════════════
const Weather = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL / 1000);

  // Location state
  const [locStatus, setLocStatus] = useState('detecting'); // detecting | detected | denied | manual
  const [coords, setCoords] = useState(null);
  const [manualCity, setManualCity] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Crop selector
  const [selectedCrop, setSelectedCrop] = useState('');

  const timerRef = useRef(null);
  const countdownRef = useRef(null);

  // ── Fetch weather from backend ──────────────────────────────────────────
  const fetchWeather = useCallback(async (lat, lon, crop = '') => {
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/api/weather?lat=${lat}&lon=${lon}${crop ? `&crop=${crop}` : ''}`;
      const res = await fetch(url);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error (${res.status})`);
      }
      const data = await res.json();
      setWeather(data);
      setLastUpdated(new Date().toLocaleTimeString('en-IN'));
      setCountdown(REFRESH_INTERVAL / 1000);
    } catch (err) {
      setError(err.message || 'Failed to fetch weather data.');
      setWeather(null);
    }
    setLoading(false);
  }, []);

  // ── GPS Location ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocStatus('denied');
      setLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        setCoords(c);
        setLocStatus('detected');
        fetchWeather(c.lat, c.lon, selectedCrop);
      },
      () => {
        setLocStatus('denied');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
    // eslint-disable-next-line
  }, []);

  // ── Auto-refresh timer ──────────────────────────────────────────────────
  useEffect(() => {
    if (!coords) return;

    timerRef.current = setInterval(() => {
      fetchWeather(coords.lat, coords.lon, selectedCrop);
    }, REFRESH_INTERVAL);

    countdownRef.current = setInterval(() => {
      setCountdown(prev => (prev > 0 ? prev - 1 : REFRESH_INTERVAL / 1000));
    }, 1000);

    return () => {
      clearInterval(timerRef.current);
      clearInterval(countdownRef.current);
    };
  }, [coords, selectedCrop, fetchWeather]);

  // ── Re-fetch when crop changes ──────────────────────────────────────────
  useEffect(() => {
    if (coords && !loading) {
      fetchWeather(coords.lat, coords.lon, selectedCrop);
    }
    // eslint-disable-next-line
  }, [selectedCrop]);

  // ── City search ─────────────────────────────────────────────────────────
  const searchCity = async () => {
    if (!manualCity.trim()) return;
    setSearchLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/geocode?city=${encodeURIComponent(manualCity)}`);
      const data = await res.json();
      setCityResults(Array.isArray(data) ? data : []);
    } catch {
      setCityResults([]);
    }
    setSearchLoading(false);
  };

  const selectCity = (city) => {
    setCoords({ lat: city.lat, lon: city.lon });
    setLocStatus('detected');
    setCityResults([]);
    setManualCity('');
    fetchWeather(city.lat, city.lon, selectedCrop);
  };

  const handleRefresh = () => {
    if (coords) fetchWeather(coords.lat, coords.lon, selectedCrop);
  };

  const formatCountdown = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const w = weather;
  const adv = w?.advisory;

  // ── Stat cards config ───────────────────────────────────────────────────
  const statCards = w ? [
    { label: 'Temperature',  value: `${w.temperature}°C`, sub: `Feels like ${w.feels_like}°C`, icon: <Thermometer size={26}/>, color: '#ef4444', bg: 'rgba(239,68,68,0.10)' },
    { label: 'Humidity',     value: `${w.humidity}%`,      sub: w.humidity > 72 ? 'Elevated' : 'Normal',  icon: <Droplets size={26}/>,    color: '#06b6d4', bg: 'rgba(6,182,212,0.10)' },
    { label: 'Wind Speed',   value: `${w.wind_speed} km/h`, sub: w.wind_speed > 20 ? 'Strong' : 'Calm',  icon: <Wind size={26}/>,        color: '#a855f7', bg: 'rgba(168,85,247,0.10)' },
    { label: 'Rain',         value: `${w.rain_probability}%`, sub: `${w.rain_mm} mm accumulated`, icon: <CloudRain size={26}/>, color: '#3b82f6', bg: 'rgba(59,130,246,0.10)' },
  ] : [];

  // advisory categories
  const advCats = adv ? [
    { title: '💧 Irrigation',  items: adv.irrigation,  color: '#3b82f6' },
    { title: '🌿 Spraying',    items: adv.spraying,    color: '#22c55e' },
    { title: '🌾 Harvesting',  items: adv.harvesting,  color: '#f59e0b' },
  ] : [];

  // ════════════════════════════════════════════════════════════════════════
  // RENDER
  // ════════════════════════════════════════════════════════════════════════
  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title">Live Weather Intelligence</h1>
          <p className="page-subtitle">Real-time weather & smart farming advice for your location.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          {/* Countdown */}
          {w && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              <Clock size={14} />
              <span>Refresh in {formatCountdown(countdown)}</span>
            </div>
          )}
          <button onClick={handleRefresh} className="btn" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} disabled={!coords || loading}>
            <RefreshCw size={15} className={loading ? 'weather-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* ── Location denied → Manual search ───────────────────────────── */}
      {locStatus === 'denied' && !coords && (
        <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid #f59e0b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <MapPin size={22} color="#f59e0b" />
            <div>
              <p style={{ fontWeight: 600 }}>Location access denied</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Enter your city or village name below to get weather data.
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <input
              value={manualCity}
              onChange={e => setManualCity(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchCity()}
              placeholder="e.g. Lucknow, Pune, Jaipur..."
              style={{
                flex: 1, padding: '0.7rem 1rem', borderRadius: '10px',
                border: '1px solid var(--border-color)', background: 'var(--bg-color)',
                color: 'var(--text-main)', fontSize: '0.95rem', outline: 'none',
              }}
            />
            <button onClick={searchCity} className="btn" disabled={searchLoading || !manualCity.trim()}>
              <Search size={16} /> {searchLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
          {/* City results */}
          {cityResults.length > 0 && (
            <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {cityResults.map((c, i) => (
                <button key={i} onClick={() => selectCity(c)} style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.75rem 1rem', borderRadius: '10px',
                  border: '1px solid var(--border-color)', background: 'var(--card-bg)',
                  color: 'var(--text-main)', cursor: 'pointer', textAlign: 'left',
                  transition: 'all 0.2s',
                }}>
                  <MapPin size={16} color="#22c55e" />
                  <span style={{ fontWeight: 500 }}>{c.name}</span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    {[c.state, c.country].filter(Boolean).join(', ')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Detecting location ────────────────────────────────────────── */}
      {locStatus === 'detecting' && (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="weather-pulse" style={{ fontSize: '3rem', marginBottom: '1rem' }}>📍</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Detecting your location...</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Please allow location access in your browser.
          </p>
        </div>
      )}

      {/* ── Loading state ─────────────────────────────────────────────── */}
      {loading && coords && (
        <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
          <div className="weather-pulse" style={{ fontSize: '3rem', marginBottom: '1rem' }}>🌤️</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Fetching live weather data...</p>
        </div>
      )}

      {/* ── Error state ───────────────────────────────────────────────── */}
      {!loading && error && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', borderLeft: '4px solid #ef4444' }}>
          <AlertTriangle size={48} color="#ef4444" style={{ marginBottom: '1rem' }} />
          <p style={{ color: '#ef4444', fontWeight: 600, marginBottom: '0.5rem' }}>Connection Error</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{error}</p>
          <button onClick={handleRefresh} className="btn" style={{ marginTop: '1.5rem', background: 'rgba(239,68,68,0.15)', color: '#ef4444' }}>
            Retry
          </button>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
           WEATHER DATA
      ══════════════════════════════════════════════════════════════════ */}
      {!loading && w && (
        <>
          {/* ── Risk Alerts Banner ───────────────────────────────────────── */}
          {adv?.risks?.some(r => r.level === 'high') && (
            <div className="weather-risk-banner" style={{ marginBottom: '1.5rem' }}>
              {adv.risks.filter(r => r.level === 'high').map((r, i) => (
                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span>{r.icon}</span> <strong>{r.label}</strong>
                  {i < adv.risks.filter(x => x.level === 'high').length - 1 && <span style={{ margin: '0 0.75rem', opacity: 0.4 }}>|</span>}
                </span>
              ))}
            </div>
          )}

          {/* ── Hero Weather Card ───────────────────────────────────────── */}
          <div className="card weather-hero" style={{ background: conditionGrad(w.condition), marginBottom: '2rem', position: 'relative', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              {/* Icon */}
              <div style={{ padding: '1rem', borderRadius: '20px', background: 'rgba(42, 47, 54, 0.6)', backdropFilter: 'blur(10px)', flexShrink: 0, border: '1px solid rgba(255,255,255,0.05)' }}>
                <img src={OWM_ICON(w.icon)} alt={w.condition} style={{ width: 80, height: 80 }} />
              </div>
              {/* Main info */}
              <div style={{ textAlign: 'center', flex: '1', minWidth: '200px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem', justifyContent: 'center' }}>
                  <MapPin size={16} color="#22c55e" />
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {w.location}{w.state ? `, ${w.state}` : ''}{w.country ? ` (${w.country})` : ''}
                  </span>
                </div>
                <div style={{ fontSize: '3.5rem', fontWeight: '700', lineHeight: 1, marginBottom: '0.25rem' }}>
                  {w.temperature}°C
                </div>
                <p style={{ fontSize: '1.1rem', textTransform: 'capitalize', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                  {w.condition_desc || w.condition}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Feels like {w.feels_like}°C · Humidity {w.humidity}% · Wind {w.wind_speed} km/h · UV {w.uv_index}
                </p>
              </div>
              {/* Timestamp */}
              {lastUpdated && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', textAlign: 'right', flexShrink: 0 }}>
                  Last updated<br />{lastUpdated}
                </p>
              )}
            </div>
          </div>

          {/* ── Stat Cards ──────────────────────────────────────────────── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.2rem', marginBottom: '2rem' }} className="weather-stats-grid">
            {statCards.map(s => (
              <div key={s.label} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.2rem 1.4rem' }}>
                <div style={{ padding: '0.75rem', borderRadius: '12px', background: s.bg, color: s.color, flexShrink: 0, display: 'flex' }}>
                  {s.icon}
                </div>
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{s.label}</p>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: s.color }}>{s.value}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{s.sub}</p>
                </div>
              </div>
            ))}
          </div>



          {/* ── Risk Alerts ─────────────────────────────────────────────── */}
          {adv?.risks && (
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={20} color="#f59e0b" /> Weather Alerts
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                {adv.risks.map((r, i) => {
                  const rc = RISK_LEVEL_COLORS[r.level] || RISK_LEVEL_COLORS.low;
                  return (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'center', gap: '0.6rem',
                      padding: '0.6rem 1.1rem', borderRadius: '999px',
                      background: rc.bg, border: `1px solid ${rc.color}30`,
                    }}>
                      <span style={{ fontSize: '1rem' }}>{r.icon}</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 500, color: rc.color }}>{r.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Farming Advisory ─────────────────────────────────────────── */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
            <h3 style={{ fontWeight: 600, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Leaf size={20} color="#22c55e" /> Smart Farming Advice
            </h3>
            {/* Crop selector */}
            <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <select
                value={selectedCrop}
                onChange={e => setSelectedCrop(e.target.value)}
                style={{
                  padding: '0.5rem 2rem 0.5rem 0.9rem', borderRadius: '10px',
                  border: '1px solid var(--border-color)', background: 'var(--card-bg)',
                  color: 'var(--text-main)', fontSize: '0.85rem', cursor: 'pointer',
                  appearance: 'none', outline: 'none',
                }}
              >
                <option value="">All Crops</option>
                {CROP_OPTIONS.filter(Boolean).map(c => (
                  <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                ))}
              </select>
              <ChevronDown size={14} style={{ position: 'absolute', right: '0.6rem', pointerEvents: 'none', color: 'var(--text-muted)' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.2rem', marginBottom: '2rem' }} className="weather-advice-grid">
            {advCats.map(cat => (
              <div key={cat.title} className="card" style={{ borderTop: `3px solid ${cat.color}`, padding: '1.4rem' }}>
                <h4 style={{ fontWeight: 600, marginBottom: '1rem', color: cat.color }}>{cat.title}</h4>
                {cat.items.map((item, i) => {
                  const lc = LEVEL_COLORS[item.level] || LEVEL_COLORS.safe;
                  return (
                    <div key={i} style={{
                      padding: '0.8rem', borderRadius: '10px',
                      background: lc.bg, borderLeft: `3px solid ${lc.border}`,
                      marginBottom: i < cat.items.length - 1 ? '0.5rem' : 0,
                    }}>
                      <p style={{ fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-main)' }}>{item.text}</p>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* ── Crop-Specific Advice ─────────────────────────────────────── */}
          {selectedCrop && adv?.crop_advice?.length > 0 && (
            <div className="card" style={{ marginBottom: '2rem', borderLeft: '4px solid #22c55e' }}>
              <h4 style={{ fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                🌾 {selectedCrop.charAt(0).toUpperCase() + selectedCrop.slice(1)} — Weather Impact
              </h4>
              {adv.crop_advice.map((item, i) => {
                const lc = LEVEL_COLORS[item.level] || LEVEL_COLORS.safe;
                return (
                  <div key={i} style={{
                    padding: '0.8rem', borderRadius: '10px',
                    background: lc.bg, borderLeft: `3px solid ${lc.border}`,
                    marginBottom: i < adv.crop_advice.length - 1 ? '0.5rem' : 0,
                  }}>
                    <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}>{item.text}</p>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── 5-Day Forecast ───────────────────────────────────────────── */}
          {w.five_day?.length > 0 && (
            <>
              <h3 style={{ fontWeight: 600, fontSize: '1.1rem', marginBottom: '1rem' }}>📅 5-Day Forecast</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '1rem', marginBottom: '2rem' }} className="weather-forecast-grid">
                {w.five_day.map((day, i) => (
                  <div key={i} className="card" style={{ textAlign: 'center', padding: '1.2rem 0.8rem' }}>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.3rem' }}>{day.day}</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginBottom: '0.5rem' }}>{day.date}</p>
                    <img src={OWM_ICON(day.icon)} alt={day.condition} style={{ width: 50, height: 50, margin: '0 auto 0.3rem' }} />
                    <p style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '0.15rem' }}>{day.temp}°C</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginBottom: '0.4rem' }}>
                      {day.temp_min}° / {day.temp_max}°
                    </p>
                    <p style={{ color: '#06b6d4', fontSize: '0.78rem' }}>{day.humidity}% 💧</p>
                    {day.rain_probability > 0 && (
                      <p style={{ color: '#3b82f6', fontSize: '0.72rem', marginTop: '0.2rem' }}>🌧️ {day.rain_probability}%</p>
                    )}
                    <span style={{
                      display: 'inline-block', marginTop: '0.5rem', fontSize: '0.7rem',
                      padding: '0.2rem 0.6rem', borderRadius: '999px',
                      textTransform: 'capitalize',
                      background: day.condition.toLowerCase().includes('rain') ? 'rgba(59,130,246,0.15)'
                        : day.condition.toLowerCase().includes('cloud') ? 'rgba(148,163,184,0.12)'
                        : 'rgba(245,158,11,0.12)',
                      color: day.condition.toLowerCase().includes('rain') ? '#60a5fa'
                        : day.condition.toLowerCase().includes('cloud') ? '#94a3b8'
                        : '#fbbf24',
                    }}>{day.description || day.condition}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Weather;
