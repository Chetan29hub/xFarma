import React, { useState } from 'react';
import { Sprout, AlertTriangle, Clock, TrendingUp, Brain, ChevronDown, ChevronUp, CheckCircle2, ShieldCheck, BarChart3, Leaf, FlaskConical } from 'lucide-react';

const CROP_OPTIONS = [
  { group: 'Cereals / Grains', items: [
    { value: 'wheat', label: 'Wheat' }, { value: 'rice', label: 'Rice' },
    { value: 'maize', label: 'Maize (Corn)' }, { value: 'barley', label: 'Barley' },
    { value: 'oats', label: 'Oats' }, { value: 'jowar', label: 'Jowar' },
    { value: 'bajra', label: 'Bajra' }, { value: 'ragi', label: 'Ragi' },
  ]},
  { group: 'Pulses / Legumes', items: [
    { value: 'gram', label: 'Gram (Chana)' }, { value: 'lentil', label: 'Lentil (Masoor)' },
    { value: 'pigeon_pea', label: 'Pigeon Pea (Tur)' }, { value: 'green_gram', label: 'Green Gram (Moong)' },
    { value: 'black_gram', label: 'Black Gram (Urad)' },
  ]},
  { group: 'Oilseeds', items: [
    { value: 'mustard', label: 'Mustard' }, { value: 'sunflower', label: 'Sunflower' },
    { value: 'groundnut', label: 'Groundnut' }, { value: 'soybean', label: 'Soybean' },
    { value: 'sesame', label: 'Sesame' },
  ]},
  { group: 'Cash Crops', items: [
    { value: 'cotton', label: 'Cotton' }, { value: 'sugarcane', label: 'Sugarcane' },
    { value: 'jute', label: 'Jute' }, { value: 'tea', label: 'Tea' }, { value: 'coffee', label: 'Coffee' },
  ]},
  { group: 'Vegetables', items: [
    { value: 'potato', label: 'Potato' }, { value: 'tomato', label: 'Tomato' },
    { value: 'onion', label: 'Onion' }, { value: 'brinjal', label: 'Brinjal' },
    { value: 'cabbage', label: 'Cabbage' },
  ]},
  { group: 'Fruits', items: [
    { value: 'mango', label: 'Mango' }, { value: 'banana', label: 'Banana' },
    { value: 'apple', label: 'Apple' }, { value: 'orange', label: 'Orange' },
    { value: 'grapes', label: 'Grapes' },
  ]},
  { group: 'Plantation', items: [
    { value: 'coconut', label: 'Coconut' }, { value: 'rubber', label: 'Rubber' },
    { value: 'arecanut', label: 'Arecanut' },
  ]},
  { group: 'Spices', items: [
    { value: 'turmeric', label: 'Turmeric' }, { value: 'chili', label: 'Chili' },
    { value: 'coriander', label: 'Coriander' }, { value: 'black_pepper', label: 'Black Pepper' },
    { value: 'cardamom', label: 'Cardamom' },
  ]},
];

const inputStyle = {
  width: '100%', padding: '0.75rem 1rem', borderRadius: '8px',
  border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-color)',
  color: 'var(--text-main)', marginBottom: '1rem', outline: 'none', fontSize: '0.9rem',
};

const labelStyle = {
  display: 'block', marginBottom: '0.4rem', color: 'var(--text-muted)',
  fontSize: '0.82rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em',
};

const FertilizerGuide = () => {
  const [formData, setFormData] = useState({
    crop: 'wheat', disease: 'healthy', soil: 'loamy',
    ph: '', nitrogen: '', phosphorus: '', potassium: '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showSoilTest, setShowSoilTest] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { crop: formData.crop, disease: formData.disease, soil: formData.soil };
      if (formData.ph) payload.ph = formData.ph;
      if (formData.nitrogen) payload.nitrogen = formData.nitrogen;
      if (formData.phosphorus) payload.phosphorus = formData.phosphorus;
      if (formData.potassium) payload.potassium = formData.potassium;

      const res = await fetch('http://localhost:5000/api/fertilizer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setResult(null);
    }
    setLoading(false);
  };

  return (
    <div>
      <h1 className="page-title">Smart Fertilizer Guide</h1>
      <p className="page-subtitle">AI-powered advisory tailored to your soil, crop, and conditions.</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', alignItems: 'start' }}>
        {/* ── Form Card ─────────────────────────────────────────────── */}
        <div className="card">
          <form onSubmit={handleSubmit}>
            <label style={labelStyle}>Crop Type</label>
            <select style={inputStyle} value={formData.crop}
              onChange={e => setFormData({ ...formData, crop: e.target.value })}>
              {CROP_OPTIONS.map(g => (
                <optgroup key={g.group} label={g.group}>
                  {g.items.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </optgroup>
              ))}
            </select>

            <label style={labelStyle}>Soil Type</label>
            <select style={inputStyle} value={formData.soil}
              onChange={e => setFormData({ ...formData, soil: e.target.value })}>
              <option value="loamy">Loamy</option>
              <option value="clay">Clay</option>
              <option value="sandy">Sandy</option>
              <option value="silt">Silt</option>
            </select>

            <label style={labelStyle}>Detected Disease (Optional)</label>
            <input type="text" style={inputStyle} value={formData.disease}
              onChange={e => setFormData({ ...formData, disease: e.target.value })}
              placeholder="e.g., Blight, Rust, Wilt, Healthy" />

            {/* Soil Test Toggle */}
            <button type="button" onClick={() => setShowSoilTest(!showSoilTest)}
              style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                background: 'none', border: 'none', color: 'var(--primary-color)',
                cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, padding: '0.5rem 0',
                marginBottom: showSoilTest ? '1rem' : '0.5rem',
              }}>
              <FlaskConical size={16} />
              {showSoilTest ? 'Hide Soil Test Data' : 'Add Soil Test Data (Optional)'}
              {showSoilTest ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showSoilTest && (
              <div style={{
                background: 'rgba(78, 168, 222, 0.06)', border: '1px solid rgba(78, 168, 222, 0.15)',
                borderRadius: '12px', padding: '1.25rem', marginBottom: '1rem',
              }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label style={labelStyle}>Soil pH</label>
                    <input type="number" step="0.1" min="0" max="14" style={inputStyle}
                      value={formData.ph}
                      onChange={e => setFormData({ ...formData, ph: e.target.value })}
                      placeholder="e.g., 6.5" />
                  </div>
                  <div>
                    <label style={labelStyle}>Nitrogen (N)</label>
                    <select style={inputStyle} value={formData.nitrogen}
                      onChange={e => setFormData({ ...formData, nitrogen: e.target.value })}>
                      <option value="">Not Tested</option>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Phosphorus (P)</label>
                    <select style={inputStyle} value={formData.phosphorus}
                      onChange={e => setFormData({ ...formData, phosphorus: e.target.value })}>
                      <option value="">Not Tested</option>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Potassium (K)</label>
                    <select style={inputStyle} value={formData.potassium}
                      onChange={e => setFormData({ ...formData, potassium: e.target.value })}>
                      <option value="">Not Tested</option>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <button type="submit" className="btn" style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Analyzing...' : 'Get Recommendation'}
            </button>
          </form>
        </div>

        {/* ── Results ───────────────────────────────────────────────── */}
        <div>
          {result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
              className="animate-fade-in">

              {/* 1. Input Summary */}
              <ResultCard title="Input Summary" icon={BarChart3} color="#4EA8DE">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {Object.entries(result.input_summary).map(([key, val]) => (
                    <div key={key}>
                      <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>
                        {key.replace(/_/g, ' ')}
                      </span>
                      <p style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '0.15rem' }}>{val}</p>
                    </div>
                  ))}
                </div>
              </ResultCard>

              {/* 2. Soil Insight */}
              <ResultCard title="Soil Insight" icon={ShieldCheck} color="#6EDC8C">
                <p style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>{result.soil_insight.description}</p>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                  <MiniTag label="Drainage" value={result.soil_insight.drainage} />
                  <MiniTag label="Nutrient Hold" value={result.soil_insight.nutrient_hold} />
                </div>
                <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.8rem', background: 'rgba(110, 220, 140, 0.06)', borderRadius: '8px', fontSize: '0.82rem' }}>
                  <strong>Tip:</strong> {result.soil_insight.tip}
                </div>
              </ResultCard>

              {/* 3. Fertilizer Plan */}
              <ResultCard title="Smart Fertilizer Plan" icon={Sprout} color="#3FA34D">
                <div style={{ padding: '1rem', background: 'rgba(63, 163, 77, 0.08)', borderRadius: '10px', marginBottom: '0.75rem' }}>
                  <p style={{ fontWeight: 700, fontSize: '1.05rem', marginBottom: '0.3rem' }}>{result.fertilizer_plan.primary}</p>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Recommended dose: <strong>{result.fertilizer_plan.dose_kg_per_hectare} kg/hectare</strong>
                  </p>
                </div>
                <p style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>Alternatives:</p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {result.fertilizer_plan.alternatives.map((alt, i) => (
                    <span key={i} style={{
                      padding: '0.3rem 0.7rem', borderRadius: '6px', fontSize: '0.78rem', fontWeight: 500,
                      background: 'rgba(63, 163, 77, 0.1)', color: '#6EDC8C',
                    }}>{alt}</span>
                  ))}
                </div>
                {result.fertilizer_plan.adjustments.length > 0 && (
                  <div style={{ marginTop: '0.75rem', padding: '0.6rem 0.8rem', background: 'rgba(242, 201, 76, 0.06)', borderRadius: '8px', borderLeft: '3px solid var(--alert-medium)' }}>
                    {result.fertilizer_plan.adjustments.map((a, i) => (
                      <p key={i} style={{ fontSize: '0.82rem', marginBottom: i < result.fertilizer_plan.adjustments.length - 1 ? '0.25rem' : 0 }}>{a}</p>
                    ))}
                  </div>
                )}
              </ResultCard>



              {/* 8. Advanced */}
              <div className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', textAlign: 'center' }}>
                  <StatBox label="Soil Health" value={`${result.soil_health_score.score}/10`} sub={result.soil_health_score.label} color="#6EDC8C" />
                  <StatBox label="Confidence" value={`${result.confidence}%`} sub="Based on data" color="#4EA8DE" />
                  <StatBox label="Best Crops" value={result.best_crop_suggestions[0]} sub={`+${result.best_crop_suggestions.length - 1} more`} color="#F2C94C" />
                </div>
                <div style={{ marginTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, marginRight: '0.25rem', alignSelf: 'center' }}>Best for this soil:</span>
                  {result.best_crop_suggestions.map((c, i) => (
                    <span key={i} style={{
                      padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 500,
                      background: 'rgba(242, 201, 76, 0.1)', color: '#F2C94C',
                    }}>{c}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Reusable Components ────────────────────────────────────────────── */

function ResultCard({ title, icon: Icon, color, children }) {
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
        <div style={{
          width: 36, height: 36, borderRadius: 10,
          background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Icon size={18} style={{ color }} />
        </div>
        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h3>
      </div>
      {children}
    </div>
  );
}

function MiniTag({ label, value }) {
  return (
    <div style={{
      padding: '0.4rem 0.7rem', borderRadius: '8px',
      background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', flex: 1,
    }}>
      <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>{label}</span>
      <p style={{ fontSize: '0.82rem', fontWeight: 500, marginTop: '0.15rem' }}>{value}</p>
    </div>
  );
}

function ScheduleItem({ label, text }) {
  return (
    <div style={{ marginBottom: '0.75rem', paddingLeft: '1rem', borderLeft: '2px solid rgba(78, 168, 222, 0.3)' }}>
      <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: '#4EA8DE', fontWeight: 600 }}>{label}</span>
      <p style={{ fontSize: '0.88rem', marginTop: '0.2rem', lineHeight: 1.5 }}>{text}</p>
    </div>
  );
}

function StatBox({ label, value, sub, color }) {
  return (
    <div style={{
      padding: '0.75rem', borderRadius: '10px',
      background: `${color}08`, border: `1px solid ${color}20`,
    }}>
      <p style={{ fontSize: '0.68rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.3rem' }}>{label}</p>
      <p style={{ fontSize: '1.25rem', fontWeight: 700, color }}>{value}</p>
      <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>{sub}</p>
    </div>
  );
}

export default FertilizerGuide;
