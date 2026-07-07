import React, { useContext, useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { LanguageContext } from '../context/LanguageContext';

const languages = [
  { code: 'en', label: 'English (EN)' },
  { code: 'hi', label: 'Hindi (HI)' },
  { code: 'mr', label: 'Marathi (MR)' }
];

export default function LanguageSelector() {
  const { currentLanguage, changeLanguage } = useContext(LanguageContext);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (langCode) => {
    changeLanguage(langCode);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 backdrop-blur-md text-white font-inter text-sm cursor-pointer"
      >
        <Globe size={18} className="text-green-400" />
        <span className="font-semibold uppercase w-6 text-center">{currentLanguage}</span>
        <ChevronDown size={14} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-40 rounded-xl bg-[#0a0f0d]/90 backdrop-blur-xl border border-white/10 shadow-2xl py-2 z-[60] overflow-hidden animate-fade-in origin-top-right">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleSelect(lang.code)}
              className="w-full text-left px-4 py-2.5 flex items-center justify-between hover:bg-white/5 transition-colors cursor-pointer border-none bg-transparent"
            >
              <span className={`text-sm font-inter ${currentLanguage === lang.code ? 'text-green-400 font-semibold' : 'text-gray-300 hover:text-white'}`}>
                {lang.label}
              </span>
              {currentLanguage === lang.code && <Check size={14} className="text-green-400" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
