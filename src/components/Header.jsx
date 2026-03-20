import { useLocation } from 'react-router-dom'
import { Search, Bell, LogOut } from 'lucide-react'

const pageTitles = {
  '/dashboard':  'Dashboard',
  '/leads':      'Leads',
  '/follow-ups': 'Follow Ups',
  '/sources':    'Sources',
  '/settings':   'Settings',
}

function userInitial(email) {
  return email ? email.charAt(0).toUpperCase() : '?'
}

export default function Header({ session, onLogout }) {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Office Leads CRM'
  const email = session?.user?.email ?? ''

  return (
    <header className="flex items-center justify-between h-14 px-6 bg-white border-b border-gray-200 shrink-0 sticky top-0 z-20">
      {/* Page title */}
      <h1 className="text-gray-800 font-semibold text-base tracking-tight">{title}</h1>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden sm:block">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
          <input
            type="text"
            placeholder="Search…"
            readOnly
            className="pl-9 pr-4 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg w-56 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition cursor-text"
          />
        </div>

        {/* Notification bell */}
        <button className="relative flex items-center justify-center w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-100 transition">
          <Bell size={17} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-blue-500 rounded-full ring-2 ring-white" />
        </button>

        {/* User email + avatar */}
        {email && (
          <div className="flex items-center gap-2 pl-1">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white text-[11px] font-bold shrink-0">
              {userInitial(email)}
            </div>
            <span className="text-xs font-medium text-gray-700 hidden md:block max-w-[140px] truncate">
              {email}
            </span>
          </div>
        )}

        {/* Logout */}
        <button
          onClick={onLogout}
          title="Sign out"
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 border border-gray-200 hover:border-red-200 rounded-lg transition-colors"
        >
          <LogOut size={13} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  )
}
