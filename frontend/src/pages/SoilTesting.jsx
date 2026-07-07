import React, { useState } from 'react';
import { TestTubes, Leaf, AlertTriangle, CheckCircle, Loader2, Sprout, FlaskConical } from 'lucide-react';

const API_BASE = 'http://localhost:5000';

const STATUS_COLORS = {
  good:     { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.3)'  },
  warning:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' },
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.3)'  },
};

const NUTRIENT_COLORS = {
  deficient: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)',  label: 'Deficient' },
  adequate:  { color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  label: 'Adequate'  },
  excess:    { color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', label: 'Excess'    },
};

const PRIORITY_STYLES = {
  high:   { borderLeft: '3px solid #ef4444', bg: 'rgba(239,68,68,0.08)'  },
  medium: { borderLeft: '3px solid #f59e0b', bg: 'rgba(245,158,11,0.08)' },
  low:    { borderLeft: '3px solid #22c55e', bg: 'rgba(34,197,94,0.08)'  },
};

const inputStyle = {
  width: '100%', padding: '0.85rem 1rem', borderRadius: '10px',
  border: '1.5px solid var(--border-color)', background: 'var(--card-bg)',
  color: 'var(--text-main)', fontSize: '1rem', outline: 'none',
};

const labelStyle = {
  display: 'block', marginBottom: '0.5rem',
  color: 'var(--text-muted)', fontWeight: 500, fontSize: '0.9rem',
};

// ── Health Score Ring ─────────────────────────────────────────────────────
const ScoreRing = ({ score, label }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const scoreColor = score >= 80 ? '#22c55e' : score >= 60 ? '#84cc16' : score >= 40 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
      <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--border-color)" strokeWidth="10" />
        <circle
          cx="70" cy="70" r={radius} fill="none"
          stroke={scoreColor} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease-out, stroke 0.5s' }}
        />
      </svg>
      <div style={{ position: 'relative', marginTop: '-105px', marginBottom: '30px', textAlign: 'center' }}>
        <div style={{ fontSize: '2.2rem', fontWeight: 700, color: scoreColor }}>{score}</div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </div>
      </div>
    </div>
  );
};

// ══════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════════════════════════════════════
const SoilTesting = () => {
  const [formData, setFormData] = useState({
    ph: '6.5',
    nitrogen: 'Medium',
    phosphorus: 'Medium',
    potassium: 'Medium',
    organic_carbon: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    const payload = {
      ph: parseFloat(formData.ph),
      nitrogen: formData.nitrogen,
      phosphorus: formData.phosphorus,
      potassium: formData.potassium,
    };
    if (formData.organic_carbon.trim()) {
      payload.organic_carbon = parseFloat(formData.organic_carbon);
    }

    try {
      const res = await fetch(`${API_BASE}/api/soil-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Server error');
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to server.');
    }
    setLoading(false);
  };

  const sc = result ? STATUS_COLORS[result.ph_status] || STATUS_COLORS.good : null;

  return (
    <div>
      <h1 className="page-title">Soil Testing & Analysis</h1>
      <p className="page-subtitle">Enter your soil test values to get AI-powered fertilizer recommendations and crop suggestions.</p>

      <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '2rem' }}>

        {/* ── Form Card ────────────────────────────────────────── */}
        <div className="card" style={{ alignSelf: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <div style={{ padding: '0.6rem', borderRadius: '12px', background: 'rgba(168,85,247,0.12)', display: 'flex' }}>
              <TestTubes size={24} color="#a855f7" />
            </div>
            <div>
              <h3 style={{ fontWeight: 600, fontSize: '1.1rem' }}>Soil Parameters</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>From lab report or testing kit</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            {/* pH */}
            <label style={labelStyle}>
              pH Level <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>(0 – 14)</span>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
              <input
                type="range" min="3" max="11" step="0.1"
                value={formData.ph}
                onChange={e => handleChange('ph', e.target.value)}
                style={{ flex: 1, accentColor: '#a855f7' }}
              />
              <input
                type="number" step="0.1" min="0" max="14"
                value={formData.ph}
                onChange={e => handleChange('ph', e.target.value)}
                style={{ ...inputStyle, width: '80px', marginBottom: 0, textAlign: 'center', fontWeight: 600 }}
              />
            </div>
            {/* pH indicator bar */}
            <div style={{ display: 'flex', gap: '2px', marginBottom: '1.5rem', borderRadius: '6px', overflow: 'hidden', height: '6px' }}>
              <div style={{ flex: 1, background: '#ef4444' }} title="Acidic" />
              <div style={{ flex: 1, background: '#f59e0b' }} title="Slightly Acidic" />
              <div style={{ flex: 1, background: '#22c55e' }} title="Neutral" />
              <div style={{ flex: 1, background: '#f59e0b' }} title="Slightly Alkaline" />
              <div style={{ flex: 1, background: '#ef4444' }} title="Alkaline" />
            </div>

            {/* NPK Dropdowns */}
            {[
              { key: 'nitrogen',   label: 'Nitrogen (N)',   emoji: '🟢' },
              { key: 'phosphorus', label: 'Phosphorus (P)', emoji: '🔵' },
              { key: 'potassium',  label: 'Potassium (K)',  emoji: '🟠' },
            ].map(({ key, label, emoji }) => (
              <div key={key} style={{ marginBottom: '1.25rem' }}>
                <label style={labelStyle}>{emoji} {label}</label>
                <select
                  style={{ ...inputStyle, cursor: 'pointer', marginBottom: 0 }}
                  value={formData[key]}
                  onChange={e => handleChange(key, e.target.value)}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
            ))}

            {/* Organic Carbon */}
            <label style={labelStyle}>
              🟤 Organic Carbon % <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>(optional)</span>
            </label>
            <input
              type="number" step="0.01" min="0" max="5"
              placeholder="e.g. 0.65"
              value={formData.organic_carbon}
              onChange={e => handleChange('organic_carbon', e.target.value)}
              style={{ ...inputStyle, marginBottom: '1.5rem' }}
            />

            {/* Submit */}
            <button type="submit" className="btn" disabled={loading} style={{ width: '100%', justifyContent: 'center', padding: '0.9rem', fontSize: '1rem' }}>
              {loading ? <><Loader2 size={18} className="weather-spin" /> Analyzing...</> : <><FlaskConical size={18} /> Analyze Soil</>}
            </button>
          </form>
        </div>

        {/* ── Results ──────────────────────────────────────────── */}
        <div>
          {/* Error */}
          {error && (
            <div className="card animate-fade-in" style={{ borderLeft: '4px solid #ef4444', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <AlertTriangle size={24} color="#ef4444" />
                <div>
                  <p style={{ fontWeight: 600, color: '#ef4444' }}>Analysis Failed</p>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* No results yet */}
          {!result && !error && !loading && (
            <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
              <TestTubes size={56} color="var(--text-muted)" style={{ marginBottom: '1rem', opacity: 0.4 }} />
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>Enter your soil values and click <strong>Analyze Soil</strong></p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.5rem' }}>Results will appear here with detailed recommendations.</p>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="card" style={{ textAlign: 'center', padding: '4rem' }}>
              <div className="weather-pulse" style={{ fontSize: '3rem', marginBottom: '1rem' }}>🧪</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem' }}>Analyzing your soil data...</p>
            </div>
          )}

          {/* Results */}
          {result && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

              {/* Condition + Score Row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }} className="responsive-grid">
                {/* Soil Condition */}
                <div className="card" style={{ background: sc.bg, border: `1.5px solid ${sc.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                    {result.ph_status === 'good' ? '✅' : result.ph_status === 'warning' ? '⚠️' : '🚨'}
                  </div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 700, color: sc.color, marginBottom: '0.25rem' }}>
                    {result.soil_condition}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    pH {result.ph_value}
                  </p>
                </div>

                {/* Health Score */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Soil Health Score
                  </p>
                  <ScoreRing score={result.health_score} label={result.score_label} />
                </div>
              </div>

              {/* Nutrient Status Cards */}
              <div>
                <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Leaf size={18} color="#22c55e" /> Nutrient Status
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                  {Object.entries(result.nutrient_status).map(([key, val]) => {
                    const nc = NUTRIENT_COLORS[val.status] || NUTRIENT_COLORS.adequate;
                    const labels = { nitrogen: 'Nitrogen (N)', phosphorus: 'Phosphorus (P)', potassium: 'Potassium (K)', organic_carbon: 'Organic C' };
                    return (
                      <div key={key} className="card" style={{ padding: '1rem', textAlign: 'center', border: `1.5px solid ${nc.color}30` }}>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>
                          {labels[key] || key}
                        </p>
                        <p style={{ fontWeight: 700, fontSize: '1.1rem', color: nc.color, marginBottom: '0.25rem' }}>
                          {val.level}
                        </p>
                        <span style={{
                          display: 'inline-block', padding: '0.15rem 0.6rem',
                          borderRadius: '999px', fontSize: '0.7rem', fontWeight: 500,
                          background: nc.bg, color: nc.color,
                        }}>
                          {nc.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recommendations */}
              <div className="card">
                <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle size={18} color="#3b82f6" /> Recommendations
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {result.recommendations.map((rec, i) => {
                    const ps = PRIORITY_STYLES[rec.priority] || PRIORITY_STYLES.low;
                    return (
                      <div key={i} style={{
                        padding: '0.85rem 1rem', borderRadius: '10px',
                        background: ps.bg, borderLeft: ps.borderLeft,
                      }}>
                        <p style={{ fontSize: '0.9rem', lineHeight: 1.6 }}>
                          <span style={{ marginRight: '0.5rem' }}>{rec.icon}</span>
                          {rec.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Crop Suggestions */}
              {result.crop_suggestions && (
                <div className="card">
                  <h3 style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Sprout size={18} color="#22c55e" /> Crop Suggestions
                  </h3>

                  {result.crop_suggestions.ideal?.length > 0 && (
                    <div style={{ marginBottom: '1rem' }}>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 500 }}>
                        ✅ Ideal for Current Soil
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {result.crop_suggestions.ideal.map(crop => (
                          <span key={crop} style={{
                            padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.82rem',
                            background: 'rgba(34,197,94,0.12)', color: '#22c55e',
                            border: '1px solid rgba(34,197,94,0.25)', fontWeight: 500,
                          }}>
                            {crop}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.crop_suggestions.after_correction?.length > 0 && (
                    <div>
                      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 500 }}>
                        🔄 Suitable After Soil Correction
                      </p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                        {result.crop_suggestions.after_correction.map(crop => (
                          <span key={crop} style={{
                            padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.82rem',
                            background: 'rgba(245,158,11,0.12)', color: '#f59e0b',
                            border: '1px solid rgba(245,158,11,0.25)', fontWeight: 500,
                          }}>
                            {crop}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SoilTesting;
