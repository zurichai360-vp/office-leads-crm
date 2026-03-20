import { Layers } from 'lucide-react'

/**
 * Generic "coming next step" placeholder card.
 * @param {string}  icon   – optional override (Lucide component)
 * @param {string}  label  – short label shown under the icon
 */
export default function PlaceholderCard({ icon: Icon = Layers, label = 'Coming in next step' }) {
  return (
    <div className="placeholder-card flex flex-col items-center gap-3 text-gray-400 select-none">
      <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
        <Icon size={22} className="text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="text-xs text-gray-400">This section will be built in the next step.</p>
    </div>
  )
}
