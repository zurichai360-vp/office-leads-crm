import { BarChart2 } from 'lucide-react'
import PlaceholderCard from '../components/PlaceholderCard'

export default function Reports() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold text-gray-800">Reports</h2>
        <p className="text-sm text-gray-500 mt-0.5">Analyze leads performance and team productivity.</p>
      </div>

      <PlaceholderCard icon={BarChart2} label="Reports & charts coming in next step" />
    </div>
  )
}
