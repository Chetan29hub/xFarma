import React, { useState, useRef, useCallback } from 'react';
import { UploadCloud, CheckCircle, AlertTriangle, ArrowLeft, RefreshCcw, Info, Ban, X, Image as ImageIcon } from 'lucide-react';

import imgGrape     from '../assets/Grape.png';
import imgMaize     from '../assets/Maize.png';
import imgSoybean   from '../assets/Soybean.png';
import imgSugarcane from '../assets/Sugarcane.png';
import imgWheat     from '../assets/Wheat.png';
import imgApple     from '../assets/apple.png';
import imgBanana    from '../assets/banana.png';
import imgChili     from '../assets/chili.png';
import imgCotton    from '../assets/cotton.png';
import imgMango     from '../assets/mango.png';
import imgOnion     from '../assets/onion.png';
import imgPotato    from '../assets/potato.png';
import imgRice      from '../assets/rice.png';
import imgTomato    from '../assets/tomato.png';

const CROPS = [
  { id: 'tomato',    name: 'Tomato',    icon: '🍅', color: '#FF6347', img: imgTomato },
  { id: 'potato',    name: 'Potato',    icon: '🥔', color: '#D2B48C', img: imgPotato },
  { id: 'rice',      name: 'Rice',      icon: '🌾', color: '#F0E68C', img: imgRice },
  { id: 'wheat',     name: 'Wheat',     icon: '🍞', color: '#F5DEB3', img: imgWheat },
  { id: 'maize',     name: 'Maize',     icon: '🌽', color: '#FFD700', img: imgMaize },
  { id: 'cotton',    name: 'Cotton',    icon: '🏵️', color: '#E8E8E8', img: imgCotton },
  { id: 'sugarcane', name: 'Sugarcane', icon: '🎋', color: '#90EE90', img: imgSugarcane },
  { id: 'mango',     name: 'Mango',     icon: '🥭', color: '#FFA500', img: imgMango },
  { id: 'banana',    name: 'Banana',    icon: '🍌', color: '#FFE135', img: imgBanana },
  { id: 'chili',     name: 'Chili',     icon: '🌶️', color: '#FF4500', img: imgChili },
  { id: 'onion',     name: 'Onion',     icon: '🧅', color: '#DEB887', img: imgOnion },
  { id: 'soybean',   name: 'Soybean',   icon: '🫛', color: '#9ACD32', img: imgSoybean },
  { id: 'apple',     name: 'Apple',     icon: '🍎', color: '#DC143C', img: imgApple },
  { id: 'grape',     name: 'Grape',     icon: '🍇', color: '#8B008B', img: imgGrape },
];

const DiseaseDetection = () => {
  const [step, setStep] = useState(1);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleCropSelect = (crop) => {
    setSelectedCrop(crop);
    setStep(2);
  };

  const processFile = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setResult({ error: 'Please upload an image file (PNG, JPG).' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setResult({ error: 'File too large. Maximum size is 5MB.' });
      return;
    }
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setFileName(file.name);
    setResult(null);
  }, []);

  const handleImageChange = (e) => {
    processFile(e.target.files[0]);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    processFile(file);
  }, [processFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const clearImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setImage(null);
    setPreview(null);
    setFileName('');
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const diagnose = async () => {
    if (!image || !selectedCrop) return;
    setLoading(true);

    const formData = new FormData();
    formData.append('image', image);
    formData.append('crop', selectedCrop.id);

    const API = import.meta.env.VITE_API_URL;

try {
  const res = await fetch(`${API}/api/detect`, {
    method: "POST",
    body: formData,
  });
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error (${res.status})`);
      }
      const data = await res.json();
      setResult(data);
    } catch (err) {
      console.error(err);
      setResult({ error: err.message || "Failed to connect to AI server." });
    }
    setLoading(false);
  };

  const reset = () => {
    setStep(1);
    setSelectedCrop(null);
    setImage(null);
    setPreview(null);
    setFileName('');
    setResult(null);
    setDragOver(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="animate-fade-in">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2.5rem' }}>
        <div>
          <h1 className="page-title">Disease Detection</h1>
          <p className="page-subtitle">AI-powered diagnosis for your crops.</p>
        </div>
        {step === 2 && (
          <button onClick={reset} className="btn" style={{ backgroundColor: 'var(--nav-hover)', color: 'var(--text-main)' }}>
            <ArrowLeft size={18} /> Change Crop
          </button>
        )}
      </div>

      {step === 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1.25rem' }}>
          {CROPS.map((crop) => (
            <div
              key={crop.id}
              onClick={() => handleCropSelect(crop)}
              style={{
                cursor: 'pointer',
                borderRadius: '16px',
                overflow: 'hidden',
                position: 'relative',
                height: '200px',
                background: crop.img
                  ? `url(${crop.img}) center/cover no-repeat`
                  : `linear-gradient(135deg, ${crop.color}33, ${crop.color}11)`,
                border: `1px solid ${crop.color}40`,
                transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px) scale(1.02)';
                e.currentTarget.style.boxShadow = `0 12px 32px ${crop.color}55`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0) scale(1)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
              }}
            >
              {/* Gradient overlay */}
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 55%, transparent 100%)',
              }} />



              {/* Bottom label */}
              <div style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                padding: '1rem 1rem 0.85rem',
              }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#fff', margin: 0 }}>{crop.name}</h3>

              </div>
            </div>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="responsive-grid" style={{ display: 'grid', gridTemplateColumns: result ? '1fr 1fr' : '1fr', gap: '2rem', transition: 'all 0.5s ease' }}>
          <div className="card" style={{ borderTop: `4px solid ${selectedCrop.color}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
              <span style={{ fontSize: '2rem' }}>{selectedCrop.icon}</span>
              <div>
                <h3 style={{ fontSize: '1.2rem' }}>Target: {selectedCrop.name}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Upload a leaf image</p>
              </div>
            </div>

            <div
              className={`upload-area ${dragOver ? 'upload-area-drag' : ''}`}
              style={{
                display: 'block',
                padding: preview ? '0' : '3rem 2rem',
                position: 'relative',
                border: preview ? '2px solid var(--border-color)' : undefined,
              }}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => !preview && fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="input-file"
                accept="image/*"
                onChange={handleImageChange}
              />
              {!preview ? (
                <>
                  <UploadCloud size={48} className="upload-icon" />
                  <h3 style={{ marginBottom: '0.5rem' }}>Drag & drop or click to upload</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>PNG, JPG up to 5MB</p>
                </>
              ) : (
                <div style={{ borderRadius: '12px', overflow: 'hidden', position: 'relative' }}>
                  <img
                    src={preview}
                    alt="Preview"
                    style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '320px', objectFit: 'contain', backgroundColor: '#0d1117' }}
                  />
                  <div style={{
                    position: 'absolute', bottom: '0', left: '0', right: '0',
                    background: 'linear-gradient(transparent, rgba(0,0,0,0.8))',
                    padding: '1.5rem 1rem 0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff', fontSize: '0.85rem' }}>
                      <ImageIcon size={16} />
                      <span style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fileName}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={clearImage}
                        style={{
                          background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px',
                          padding: '0.4rem 0.75rem', color: '#fff', cursor: 'pointer', display: 'flex',
                          alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem'
                        }}
                      >
                        <X size={14} /> Remove
                      </button>
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); fileInputRef.current?.click(); }}
                        style={{
                          background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '8px',
                          padding: '0.4rem 0.75rem', color: '#fff', cursor: 'pointer', display: 'flex',
                          alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem'
                        }}
                      >
                        <RefreshCcw size={14} /> Change
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button 
              className="btn" 
              style={{ width: '100%', marginTop: '1.5rem', justifyContent: 'center', padding: '1rem' }}
              disabled={!image || loading}
              onClick={diagnose}
            >
              {loading ? (
                <>
                  <RefreshCcw size={20} className="weather-spin" />
                  Analyzing with XFarma AI...
                </>
              ) : 'Run Diagnostic Scan'}
            </button>
          </div>

          {result && result.error && (
            <div className="card animate-fade-in" style={{
              borderLeft: '6px solid var(--alert-high)',
              background: 'linear-gradient(145deg, var(--card-bg) 0%, #1c222b 100%)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                <AlertTriangle color="var(--alert-high)" size={28} />
                <h3 style={{ fontSize: '1.2rem' }}>Analysis Failed</h3>
              </div>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>{result.error}</p>
              <button onClick={diagnose} className="btn" style={{ width: '100%', justifyContent: 'center' }}>
                <RefreshCcw size={18} /> Retry Scan
              </button>
            </div>
          )}

          {result && !result.error && (
            <div className="card animate-fade-in" style={{
              borderLeft: `6px solid ${result.disease === 'Healthy' ? 'var(--alert-safe)' : 'var(--alert-high)'}`,
              background: 'linear-gradient(145deg, var(--card-bg) 0%, #1c222b 100%)'
            }}>
              {result.source === 'local_knowledge_base' && (
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'rgba(255,193,7,0.15)', color: '#FFC107', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Info size={16} /> {result.reason || 'AI analysis quota exceeded. Showing known conditions below.'}
                </div>
              )}
              {result.source === 'gemini_ai_unverified' && (
                <div style={{ padding: '0.5rem 0.75rem', borderRadius: '8px', backgroundColor: 'rgba(255,193,7,0.15)', color: '#FFC107', fontSize: '0.85rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Info size={16} /> AI could not confidently match the result to a known {selectedCrop.name} disease. Try a clearer photo.
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  {result.disease === 'Healthy' ? <CheckCircle color="var(--alert-safe)" size={32} /> : <AlertTriangle color="var(--alert-high)" size={32} />}
                  <h2 style={{ fontSize: '1.8rem', fontWeight: '700' }}>{result.disease}</h2>
                </div>
                <div style={{ padding: '0.4rem 0.8rem', borderRadius: '20px', backgroundColor: 'rgba(255,255,255,0.05)', fontSize: '0.85rem', fontWeight: '600' }}>
                  {result.confidence} AI Confidence
                </div>
              </div>

              {(() => {
                const raw = result.confidence || '';
                let barWidth = '50%';
                if (raw.includes('%')) barWidth = raw;
                else if (raw.toLowerCase() === 'high') barWidth = '90%';
                else if (raw.toLowerCase() === 'medium') barWidth = '65%';
                else if (raw.toLowerCase() === 'low') barWidth = '35%';
                return (
              <div style={{ marginBottom: '2rem' }}>
                <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--border-color)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div style={{ 
                    width: barWidth, 
                    height: '100%', 
                    backgroundColor: result.disease === 'Healthy' ? 'var(--alert-safe)' : 'var(--alert-high)',
                    boxShadow: `0 0 10px ${result.disease === 'Healthy' ? 'var(--alert-safe)' : 'var(--alert-high)'}80`,
                    transition: 'width 0.8s ease'
                  }}></div>
                </div>
              </div>
                );
              })()}

              <div style={{ display: 'grid', gap: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.05)', height: 'fit-content' }}>
                    <Info size={20} color="var(--support-blue)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Reason</h4>
                    <p style={{ fontSize: '1rem' }}>{result.reason}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'rgba(110, 220, 140, 0.1)', height: 'fit-content' }}>
                    <CheckCircle size={20} color="var(--alert-safe)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--alert-safe)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Treatment Plan</h4>
                    <p style={{ fontSize: '1rem', fontWeight: '500' }}>{result.treatment}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ padding: '0.5rem', borderRadius: '8px', backgroundColor: 'rgba(255, 107, 107, 0.1)', height: 'fit-content' }}>
                    <Ban size={20} color="var(--alert-high)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.9rem', color: 'var(--alert-high)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Prevention</h4>
                    <p style={{ fontSize: '1rem' }}>{result.prevention}</p>
                  </div>
                </div>
              </div>

              {result.known_diseases && result.known_diseases.length > 0 && (
                <div style={{ marginTop: '1.5rem', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)' }}>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                    Detectable {selectedCrop?.name} Conditions
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {result.known_diseases.map((d, i) => (
                      <span key={i} style={{ padding: '0.25rem 0.6rem', borderRadius: '12px', fontSize: '0.8rem', backgroundColor: d === 'Healthy' ? 'rgba(110,220,140,0.15)' : 'rgba(255,255,255,0.08)', color: d === 'Healthy' ? 'var(--alert-safe)' : 'var(--text-main)' }}>
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button onClick={reset} className="btn" style={{ width: '100%', marginTop: '2rem', backgroundColor: 'transparent', border: '1px solid var(--border-color)', justifyContent: 'center' }}>
                New Scan
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DiseaseDetection;
