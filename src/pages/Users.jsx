import { UserCog } from 'lucide-react'
import PlaceholderCard from '../components/PlaceholderCard'

export default function Users() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Users</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage system users, roles, and permissions.</p>
        </div>
        <div className="h-9 w-32 bg-gray-100 rounded-lg animate-pulse" />
      </div>

      <PlaceholderCard icon={UserCog} label="User management coming in next step" />
    </div>
  )
}
