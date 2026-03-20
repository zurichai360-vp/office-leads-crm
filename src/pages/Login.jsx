import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Briefcase, Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const navigate = useNavigate()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(false)
  const [authError, setAuthError] = useState('')

  function validate() {
    const next = {}
    if (!email.trim())    next.email    = 'Email address is required.'
    if (!password.trim()) next.password = 'Password is required.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setAuthError('')
    if (!validate()) return

    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)

    if (error) {
      setAuthError(error.message)
      return
    }

    navigate('/dashboard')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[380px]">

        {/* Brand header */}
        <div className="flex flex-col items-center mb-7 gap-3">
          <div className="flex items-center justify-center w-11 h-11 bg-blue-600 rounded-xl shadow-md shadow-blue-200">
            <Briefcase size={20} className="text-white" />
          </div>
          <div className="text-center">
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">Office Leads CRM</h1>
            <p className="text-xs text-gray-500 mt-0.5">Internal Leads Management System</p>
          </div>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm shadow-gray-100 px-7 py-7">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">

            {/* Email */}
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-gray-700">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errors.email) setErrors((p) => ({ ...p, email: undefined }))
                }}
                className={[
                  'w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white outline-none transition',
                  'placeholder-gray-400 text-gray-800',
                  'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500',
                  errors.email
                    ? 'border-red-400 focus:ring-red-400/20 focus:border-red-400'
                    : 'border-gray-300',
                ].join(' ')}
              />
              {errors.email && (
                <p className="flex items-center gap-1.5 text-xs text-red-500 mt-1">
                  <AlertCircle size={12} className="shrink-0" />
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errors.password) setErrors((p) => ({ ...p, password: undefined }))
                  }}
                  className={[
                    'w-full px-3.5 py-2.5 pr-10 text-sm rounded-lg border bg-white outline-none transition',
                    'placeholder-gray-400 text-gray-800',
                    'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500',
                    errors.password
                      ? 'border-red-400 focus:ring-red-400/20 focus:border-red-400'
                      : 'border-gray-300',
                  ].join(' ')}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  tabIndex={-1}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="flex items-center gap-1.5 text-xs text-red-500 mt-1">
                  <AlertCircle size={12} className="shrink-0" />
                  {errors.password}
                </p>
              )}
            </div>

            {/* Supabase auth error */}
            {authError && (
              <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 leading-snug">{authError}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>

          </form>

          {/* Helper text */}
          <p className="text-center text-[11px] text-gray-400 mt-4">
            For authorized team members only
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-gray-400 mt-5">
          &copy; {new Date().getFullYear()} Office Leads CRM
        </p>

      </div>
    </div>
  )
}
