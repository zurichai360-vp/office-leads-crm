import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell, AlertCircle, Loader2, CheckCircle, Search, X, ArrowRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

// ── Formatters ────────────────────────────────────────────────────────────────

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function remarksPreview(text, max = 100) {
  if (!text) return ''
  const t = text.trim()
  return t.length > max ? t.slice(0, max) + '…' : t
}

// ── Classification (mirrors LeadDetails) ──────────────────────────────────────

function isPending(fu) {
  return !fu.completed_at && fu.status?.toLowerCase() !== 'completed'
}

function fuClassify(fu) {
  if (!isPending(fu)) return 'completed'
  const now = new Date()
  const scheduled = new Date(fu.scheduled_at)
  if (scheduled < now) return 'overdue'
  if (
    scheduled.getFullYear() === now.getFullYear() &&
    scheduled.getMonth()    === now.getMonth()    &&
    scheduled.getDate()     === now.getDate()
  ) return 'due_today'
  return 'upcoming'
}

const CLS = {
  overdue:   { badge: 'bg-rose-100 text-rose-700 border-rose-200',         label: 'Overdue',   bar: 'bg-rose-400',    dateCls: 'text-rose-700 font-semibold' },
  due_today: { badge: 'bg-amber-100 text-amber-700 border-amber-200',      label: 'Due Today', bar: 'bg-amber-400',   dateCls: 'text-amber-700 font-semibold' },
  upcoming:  { badge: 'bg-sky-100 text-sky-700 border-sky-200',            label: 'Upcoming',  bar: 'bg-sky-300',     dateCls: 'text-gray-700' },
  completed: { badge: 'bg-emerald-100 text-emerald-700 border-emerald-200', label: 'Completed', bar: 'bg-emerald-300', dateCls: 'text-gray-400' },
}

// ── Lead status badge ─────────────────────────────────────────────────────────

function LeadStatusBadge({ status }) {
  if (!status) return null
  const { name, color } = status
  if (color) {
    return (
      <span
        className="text-[10px] font-semibold px-2 py-0.5 rounded-full border"
        style={{ backgroundColor: color + '20', color, borderColor: color + '40' }}
      >
        {name}
      </span>
    )
  }
  return (
    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-gray-100 text-gray-600 border-gray-200">
      {name}
    </span>
  )
}

// ── Follow-up card ────────────────────────────────────────────────────────────

function FUCard({ fu, completing, onMarkComplete, onViewLead }) {
  const cls  = fuClassify(fu)
  const s    = CLS[cls]
  const pend = isPending(fu)
  const lead = fu.leads
  const preview = remarksPreview(fu.remarks)

  return (
    <div className={`flex gap-0 transition-colors hover:bg-gray-50/50 ${!pend ? 'opacity-80' : ''}`}>
      {/* Left colour bar */}
      <div className={`w-1 shrink-0 rounded-l-none ${s.bar}`} />

      {/* Content */}
      <div className="flex-1 px-5 py-4 flex items-start gap-4 min-w-0">

        {/* Date + badge */}
        <div className="shrink-0 w-[148px]">
          <p className={`text-sm leading-tight ${s.dateCls}`}>{formatDateTime(fu.scheduled_at)}</p>
          <span className={`mt-1.5 inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full border ${s.badge}`}>
            {s.label}
          </span>
          {fu.completed_at && (
            <p className="text-[11px] text-emerald-600 mt-1 font-medium leading-tight">
              Done: {formatDateTime(fu.completed_at)}
            </p>
          )}
        </div>

        {/* Lead + remarks */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className={`text-sm font-semibold ${pend ? 'text-gray-800' : 'text-gray-400'}`}>
              {lead?.full_name ?? '—'}
            </p>
            {lead?.lead_code && (
              <span className="text-[10px] font-mono text-gray-400">{lead.lead_code}</span>
            )}
            <LeadStatusBadge status={lead?.lead_statuses} />
          </div>
          {preview ? (
            <p className={`text-xs mt-1 leading-snug ${pend ? 'text-gray-500' : 'text-gray-400'}`}>
              {preview}
            </p>
          ) : (
            <p className="text-xs mt-1 text-gray-300 italic">No remarks</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <button
            onClick={onViewLead}
            className="flex items-center gap-1 text-[11px] font-medium text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100 transition-colors"
          >
            <ArrowRight size={11} />
            View Lead
          </button>
          {pend && (
            <button
              onClick={onMarkComplete}
              disabled={completing}
              className="flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <CheckCircle size={11} />
              {completing ? 'Saving…' : 'Mark Done'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function FollowUps() {
  const navigate = useNavigate()

  const [followUps,    setFollowUps]    = useState([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState(null)
  const [completingId, setCompletingId] = useState(null)
  const [completeError,setCompleteError]= useState('')
  const [filter,       setFilter]       = useState('all')
  const [searchTerm,   setSearchTerm]   = useState('')

  const fetchFollowUps = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('follow_ups')
      .select(`
        id, lead_id, scheduled_at, status, remarks, completed_at, created_at,
        leads!lead_id (
          id, lead_code, full_name,
          lead_statuses!status_id ( id, name, color )
        )
      `)
      .order('scheduled_at', { ascending: true })
    if (error) setError(error.message)
    else       setFollowUps(data)
    setLoading(false)
  }, [])

  useEffect(() => { fetchFollowUps() }, [fetchFollowUps])

  async function handleMarkComplete(fu) {
    setCompletingId(fu.id)
    setCompleteError('')
    const now = new Date().toISOString()

    const { error: fuErr } = await supabase
      .from('follow_ups')
      .update({ status: 'Completed', completed_at: now })
      .eq('id', fu.id)

    if (fuErr) {
      setCompleteError(fuErr.message)
      setCompletingId(null)
      return
    }

    // Best-effort: keep lead last_activity_at fresh (mirrors LeadDetails)
    if (fu.lead_id) {
      await supabase.from('leads').update({ last_activity_at: now }).eq('id', fu.lead_id)
    }

    await fetchFollowUps()
    setCompletingId(null)
  }

  // ── Derived data ──────────────────────────────────────────────────────────

  const summary = useMemo(() => {
    let pending = 0, overdue = 0, due_today = 0, upcoming = 0, completed = 0
    followUps.forEach((fu) => {
      const cls = fuClassify(fu)
      if      (cls === 'overdue')   { pending++; overdue++ }
      else if (cls === 'due_today') { pending++; due_today++ }
      else if (cls === 'upcoming')  { pending++; upcoming++ }
      else completed++
    })
    return { total: followUps.length, pending, overdue, due_today, upcoming, completed }
  }, [followUps])

  const visibleFollowUps = useMemo(() => {
    let result = followUps

    // Filter
    if      (filter === 'pending')   result = result.filter((fu) => isPending(fu))
    else if (filter === 'completed') result = result.filter((fu) => !isPending(fu))
    else if (filter === 'overdue')   result = result.filter((fu) => isPending(fu) && fuClassify(fu) === 'overdue')
    else if (filter === 'due_today') result = result.filter((fu) => isPending(fu) && fuClassify(fu) === 'due_today')
    else if (filter === 'upcoming')  result = result.filter((fu) => isPending(fu) && fuClassify(fu) === 'upcoming')

    // Search
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase()
      result = result.filter((fu) =>
        [fu.leads?.full_name, fu.leads?.lead_code, fu.remarks]
          .some((f) => f?.toLowerCase().includes(term))
      )
    }

    return result
  }, [followUps, filter, searchTerm])

  // ── Render ────────────────────────────────────────────────────────────────

  const hasFilters  = filter !== 'all' || searchTerm.trim() !== ''
  const trueEmpty   = !loading && !error && followUps.length === 0
  const filteredEmpty = !loading && !error && followUps.length > 0 && visibleFollowUps.length === 0

  const chips = [
    { key: 'all',       label: 'All',       count: summary.total    },
    { key: 'pending',   label: 'Pending',   count: summary.pending  },
    { key: 'overdue',   label: 'Overdue',   count: summary.overdue  },
    { key: 'due_today', label: 'Due Today', count: summary.due_today },
    { key: 'upcoming',  label: 'Upcoming',  count: summary.upcoming  },
    { key: 'completed', label: 'Completed', count: summary.completed },
  ]

  return (
    <div className="space-y-5">

      {/* Page header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800">Follow-ups</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Track and manage upcoming and overdue follow-ups across all leads.
        </p>
      </div>

      {/* Summary row */}
      {!loading && !error && followUps.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex divide-x divide-gray-100">
            {[
              { label: 'Total',     count: summary.total,     color: 'text-gray-700'    },
              { label: 'Pending',   count: summary.pending,   color: 'text-gray-700'    },
              { label: 'Overdue',   count: summary.overdue,   color: 'text-rose-600'    },
              { label: 'Due Today', count: summary.due_today, color: 'text-amber-600'   },
              { label: 'Upcoming',  count: summary.upcoming,  color: 'text-sky-600'     },
              { label: 'Completed', count: summary.completed, color: 'text-emerald-600' },
            ].map(({ label, count, color }) => (
              <div key={label} className="flex-1 text-center px-3 py-3.5 min-w-[60px]">
                <p className={`text-xl font-bold ${count > 0 ? color : 'text-gray-300'}`}>{count}</p>
                <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">

        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-gray-100 space-y-3">

          {/* Search row */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search lead name, code, remarks…"
                className="w-full pl-8 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-colors"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {hasFilters && (
              <button
                onClick={() => { setFilter('all'); setSearchTerm('') }}
                className="text-xs text-gray-500 hover:text-gray-700 hover:underline font-medium shrink-0"
              >
                Clear Filters
              </button>
            )}

            {!loading && !error && (
              <span className="ml-auto text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium whitespace-nowrap">
                {visibleFollowUps.length} {visibleFollowUps.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>

          {/* Filter chips */}
          {!loading && !error && followUps.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {chips.map(({ key, label, count }) => {
                const active = filter === key
                return (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300 hover:bg-gray-100'
                    }`}
                  >
                    {label}
                    <span className={`text-[10px] font-semibold min-w-[16px] text-center ${
                      active ? 'text-blue-100' : 'text-gray-400'
                    }`}>
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Mark-complete error */}
        {completeError && (
          <div className="flex items-start gap-2.5 mx-5 my-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 leading-snug">{completeError}</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-gray-400">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Loading follow-ups…</span>
          </div>
        )}

        {/* Fetch error */}
        {!loading && error && (
          <div className="flex items-start gap-2.5 mx-5 my-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 leading-snug">{error}</p>
          </div>
        )}

        {/* True empty */}
        {trueEmpty && (
          <div className="px-6 py-16 text-center">
            <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center mb-3 mx-auto">
              <Bell size={20} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500">No follow-ups found yet.</p>
            <p className="text-xs text-gray-400 mt-1">
              Add follow-ups from a lead&apos;s detail page to track them here.
            </p>
          </div>
        )}

        {/* Filtered / search empty */}
        {filteredEmpty && (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-gray-500">No follow-ups match the current filters.</p>
            <button
              onClick={() => { setFilter('all'); setSearchTerm('') }}
              className="mt-2 text-xs text-blue-600 hover:underline font-medium"
            >
              Clear Filters
            </button>
          </div>
        )}

        {/* List */}
        {!loading && !error && visibleFollowUps.length > 0 && (
          <div className="divide-y divide-gray-100">
            {visibleFollowUps.map((fu) => (
              <FUCard
                key={fu.id}
                fu={fu}
                completing={completingId === fu.id}
                onMarkComplete={() => handleMarkComplete(fu)}
                onViewLead={() => navigate(`/leads/${fu.lead_id}`)}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
