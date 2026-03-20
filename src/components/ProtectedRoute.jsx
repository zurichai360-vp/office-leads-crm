import { Navigate } from 'react-router-dom'

/**
 * Wraps any route that requires an active Supabase session.
 * Props:
 *   session  – the Supabase session object (or null)
 *   children – the element(s) to render when authenticated
 */
export default function ProtectedRoute({ session, children }) {
  if (!session) {
    return <Navigate to="/login" replace />
  }
  return children
}
