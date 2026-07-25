import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import HomePage from './components/HomePage'
import LoginPage from './components/LoginPage'
import RegisterPage from './components/RegisterPage'
import OnboardingPage from './components/onboarding/OnboardingPage'
import ImportPage from './components/onboarding/ImportPage'
import BuildBusinessPage from './components/onboarding/manual/BuildBusinessPage'
import PreferencesPage from './components/onboarding/preferences/PreferencesPage'
import CongratulationsPage from './components/onboarding/congratulations/CongratulationsPage'
import DashboardPage from './components/dashboard/DashboardPage'
import SmartRouteGuard from './components/onboarding/SmartRouteGuard'
import { useState, useEffect } from 'react'
import LanguageSelectionScreen from './components/LanguageSelectionScreen'
import { authService } from './api/authService'
import './App.css'


function App() {
  const navigate = useNavigate()
  const [lang, setLang] = useState(localStorage.getItem('vyaparbuddy_language'))

  useEffect(() => {
    const handleLangChanged = () => {
      setLang(localStorage.getItem('vyaparbuddy_language'));
    };
    window.addEventListener('vyaparbuddy_lang_changed', handleLangChanged);
    return () => window.removeEventListener('vyaparbuddy_lang_changed', handleLangChanged);
  }, []);

  if (!lang) {
    return <LanguageSelectionScreen onComplete={(lng) => setLang(lng)} />
  }

  return (
    <main className="app-shell">
      <Routes>
        <Route
          path="/"
          element={
            authService.isAuthenticated() ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <HomePage
                onLogin={() => navigate('/login')}
                onRegister={() => navigate('/register')}
              />
            )
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/onboarding"
          element={
            <SmartRouteGuard type="onboarding">
              <OnboardingPage />
            </SmartRouteGuard>
          }
        />
        <Route
          path="/onboarding/import"
          element={
            <SmartRouteGuard type="onboarding">
              <ImportPage />
            </SmartRouteGuard>
          }
        />
        <Route
          path="/onboarding/build"
          element={
            <SmartRouteGuard type="onboarding">
              <BuildBusinessPage />
            </SmartRouteGuard>
          }
        />
        <Route
          path="/onboarding/preferences"
          element={
            <SmartRouteGuard type="onboarding">
              <PreferencesPage />
            </SmartRouteGuard>
          }
        />
        <Route
          path="/onboarding/complete"
          element={
            <SmartRouteGuard type="onboarding">
              <CongratulationsPage />
            </SmartRouteGuard>
          }
        />
        <Route
          path="/dashboard"
          element={
            <SmartRouteGuard type="dashboard">
              <DashboardPage />
            </SmartRouteGuard>
          }
        />
        <Route 
          path="*" 
          element={
            authService.isAuthenticated() ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Navigate to="/" replace />
            )
          } 
        />
      </Routes>
    </main>
  )
}

export default App
