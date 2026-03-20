import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users2,
  Bell,
  Globe,
  Settings,
  Briefcase,
} from 'lucide-react'

const navItems = [
  { label: 'Dashboard',  to: '/dashboard',  icon: LayoutDashboard },
  { label: 'Leads',      to: '/leads',      icon: Users2 },
  { label: 'Follow Ups', to: '/follow-ups', icon: Bell },
  { label: 'Sources',    to: '/sources',    icon: Globe },
  { label: 'Settings',   to: '/settings',   icon: Settings },
]

function userInitial(email) {
  return email ? email.charAt(0).toUpperCase() : '?'
}

export default function Sidebar({ session }) {
  const email = session?.user?.email ?? ''

  return (
    <aside className="flex flex-col w-60 min-h-screen bg-[#0f172a] shrink-0">
      {/* Logo / Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
        <div className="flex items-center justify-center w-8 h-8 bg-blue-600 rounded-lg shrink-0">
          <Briefcase size={16} className="text-white" />
        </div>
        <div>
          <p className="text-white font-semibold text-sm leading-tight">Office Leads</p>
          <p className="text-slate-400 text-[11px]">CRM System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 px-3 pb-2 pt-1">
          Main Menu
        </p>

        {navItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                isActive
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  size={17}
                  className={isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-300'}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom: logged-in user */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
            {userInitial(email)}
          </div>
          <p className="text-slate-400 text-[11px] truncate min-w-0">
            {email || 'Loading…'}
          </p>
        </div>
      </div>
    </aside>
  )
}
