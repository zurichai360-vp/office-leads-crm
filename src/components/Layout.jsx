import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Header from './Header'

export default function Layout({ session, onLogout }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar session={session} onLogout={onLogout} />

      <div className="flex flex-col flex-1 min-w-0">
        <Header session={session} onLogout={onLogout} />

        <main className="flex-1 p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
