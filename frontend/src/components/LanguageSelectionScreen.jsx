import React from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/authService';
import logoImg from '../assets/logo.png';
import './LanguageSelectionScreen.css';

const LANGUAGES = [
  { code: 'en', label: 'English', desc: 'Manage your business in English', native: 'English' },
  { code: 'hi', label: 'Hindi', desc: 'हिंदी में अपना व्यापार प्रबंधित करें', native: 'हिंदी' },
  { code: 'gu', label: 'Gujarati', desc: 'ગુજરાતીમાં તમારા ધંધાનો હિસાબ રાખો', native: 'ગુજરાતી' },
];

export default function LanguageSelectionScreen({ onComplete }) {
  const { i18n } = useTranslation();

  const handleSelectLanguage = async (code) => {
    // 1. Change locale in i18next
    i18n.changeLanguage(code);

    // 2. Cache in localStorage
    localStorage.setItem('vyaparbuddy_language', code);

    // 3. Persist to backend if logged in
    const token = localStorage.getItem('vyaparbuddy_access_token');
    if (token) {
      try {
        await api.patch('/auth/business/me/', { language: code });
      } catch (err) {
        console.warn('Failed to persist language setting to backend:', err);
      }
    }

    // 4. Close the overlay
    if (onComplete) {
      onComplete(code);
    }
  };

  return (
    <div className="lang-screen">
      {/* Glow backgrounds */}
      <div className="lang-screen__mesh">
        <div className="lang-screen__blob lang-screen__blob--1" />
        <div className="lang-screen__blob lang-screen__blob--2" />
      </div>

      <div className="lang-screen__panel animate-scale-in">
        <div className="lang-screen__brand">
          <img src={logoImg} alt="VyaparBuddy Logo" className="lang-screen__logo" />
          <span>VyaparBuddy</span>
        </div>

        <div className="lang-screen__header">
          <h1>Choose your language</h1>
          <h2>તમારી ભાષા પસંદ કરો</h2>
          <h2>अपनी भाषा चुनें</h2>
        </div>

        <div className="lang-screen__grid">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              className="lang-screen__card"
              onClick={() => handleSelectLanguage(lang.code)}
              aria-label={`Select ${lang.label}`}
            >
              <span className="lang-screen__native">{lang.native}</span>
              <span className="lang-screen__english">{lang.label}</span>
              <span className="lang-screen__desc">{lang.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
