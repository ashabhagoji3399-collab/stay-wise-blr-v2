import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { APIProvider } from '@vis.gl/react-google-maps'
import { AuthProvider } from './context/AuthContext'
import { CompareProvider } from './context/CompareContext'
import ErrorBoundary from './components/ErrorBoundary'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import CompareTray from './components/CompareTray'
import HomePage from './pages/HomePage'
import ExplorePage from './pages/ExplorePage'
import PropertyDetailPage from './pages/PropertyDetailPage'
import SavedPage from './pages/SavedPage'
import ComparePage from './pages/ComparePage'
import LocalityGuidePage from './pages/LocalityGuidePage'
import AuthPage from './pages/AuthPage'
import OwnerDashboardPage from './pages/OwnerDashboardPage'
import AdminDashboardPage from './pages/AdminDashboardPage'

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ''

function AppContent() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false)

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true)
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded)
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded)
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F0] text-[#15221B]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <Navbar />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/localities" element={<LocalityGuidePage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/stay/:id" element={<PropertyDetailPage />} />
          <Route path="/saved" element={<SavedPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/owner" element={<OwnerDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <CompareTray />
      <Footer />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <CompareProvider>
            {MAPS_API_KEY ? (
              <APIProvider
                apiKey={MAPS_API_KEY}
                libraries={['places', 'marker']}
                language="en"
                region="IN"
              >
                <AppContent />
              </APIProvider>
            ) : (
              <AppContent />
            )}
          </CompareProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}
