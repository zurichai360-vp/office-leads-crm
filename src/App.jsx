import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { supabase } from './lib/supabase'
import ProtectedRoute from './components/ProtectedRoute'
import Layout      from './components/Layout'
import Dashboard   from './pages/Dashboard'
import Leads       from './pages/Leads'
import LeadDetails from './pages/LeadDetails'
import FollowUps   from './pages/FollowUps'
import Sources     from './pages/Sources'
import Settings    from './pages/Settings'
import Login       from './pages/Login'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Resolve the persisted session on first load
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    // Keep session in sync for the lifetime of the app
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    )

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    // onAuthStateChange fires with session=null → ProtectedRoute redirects automatically
  }

  // Avoid rendering routes before the initial session check resolves
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<Login />} />

        {/* Protected shell — ProtectedRoute guards the entire Layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute session={session}>
              <Layout session={session} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        >
          {/* Index: redirect based on session presence */}
          <Route
            index
            element={<Navigate to={session ? '/dashboard' : '/login'} replace />}
          />
          <Route path="dashboard"  element={<Dashboard session={session} />} />
          <Route path="leads"      element={<Leads />} />
          <Route path="leads/:id"  element={<LeadDetails />} />
          <Route path="follow-ups" element={<FollowUps />} />
          <Route path="sources"    element={<Sources />} />
          <Route path="settings"   element={<Settings />} />
        </Route>

        {/* Fallback */}
        <Route
          path="*"
          element={<Navigate to={session ? '/dashboard' : '/login'} replace />}
        />
      </Routes>
    </BrowserRouter>
  )
}
