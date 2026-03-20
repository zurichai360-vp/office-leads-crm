import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users2,
  CalendarClock,
  CheckCircle2,
  Plus,
  Bell,
  Globe,
  InboxIcon,
  AlertCircle,
  Loader2,
  CheckCircle,
  Clock,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import AddLeadModal from '../components/AddLeadModal'

// ── Formatters ────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function formatTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

// ── Shared section states ─────────────────────────────────────────────────────

function SectionLoading({ text = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-gray-400">
      <Loader2 size={16} className="animate-spin" />
      <span className="text-sm">{text}</span>
    </div>
  )
}

function SectionError({ message }) {
  return (
    <div className="flex items-start gap-2.5 mx-5 my-5 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
      <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
      <p className="text-xs text-red-600 leading-snug">{message}</p>
    </div>
  )
}

function SectionEmpty({ text, subtext }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
        <InboxIcon size={18} className="text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-500">{text}</p>
      {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
    </div>
  )
}

// ── Badges ────────────────────────────────────────────────────────────────────

function LeadStatusBadge({ status }) {
  if (!status) return <span className="text-xs text-gray-400">—</span>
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

// ── Today's follow-up item ────────────────────────────────────────────────────

function classifyFU(fu) {
  if (fu.completed_at || fu.status?.toLowerCase() === 'completed') return 'completed'
  if (new Date(fu.scheduled_at) < new Date()) return 'overdue'
  return 'pending'
}

const TODAY_FU_BADGE = {
  completed: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Completed' },
  overdue:   { cls: 'bg-rose-50 text-rose-700 border-rose-200',           label: 'Overdue'   },
  pending:   { cls: 'bg-amber-50 text-amber-700 border-amber-200',        label: 'Due Today' },
}

function TodayItemBadge({ kind }) {
  const { cls, label } = TODAY_FU_BADGE[kind] ?? TODAY_FU_BADGE.pending
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      {label}
    </span>
  )
}

function TodayFUItem({ fu, onClick }) {
  const lead = fu.leads
  const kind = classifyFU(fu)
  const rowBg =
    kind === 'completed' ? 'bg-emerald-50/20' :
    kind === 'overdue'   ? 'bg-rose-50/20'    : ''

  return (
    <div
      onClick={onClick}
      className={`px-5 py-4 hover:bg-gray-50/60 transition-colors cursor-pointer ${rowBg}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="text-sm font-medium text-gray-800 truncate">
              {lead?.full_name ?? '—'}
            </p>
            {lead?.lead_code && (
              <span className="text-[10px] text-gray-400 font-mono shrink-0">
                {lead.lead_code}
              </span>
            )}
          </div>
          {lead?.company_name && (
            <p className="text-xs text-gray-400">{lead.company_name}</p>
          )}
          {fu.remarks && (
            <p className="text-xs text-gray-500 mt-1 truncate">{fu.remarks}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <p className="text-xs font-semibold text-gray-700">{formatTime(fu.scheduled_at)}</p>
          <TodayItemBadge kind={kind} />
        </div>
      </div>
    </div>
  )
}

// ── Recent lead row ───────────────────────────────────────────────────────────

function RecentLeadRow({ lead, onClick }) {
  const meta = [lead.company_name, lead.lead_sources?.name].filter(Boolean).join(' · ')

  return (
    <div
      onClick={onClick}
      className="px-5 py-3.5 hover:bg-gray-50/70 transition-colors cursor-pointer flex items-center gap-4"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-800 truncate">{lead.full_name}</p>
          {lead.lead_code && (
            <span className="text-[10px] text-gray-400 font-mono shrink-0">{lead.lead_code}</span>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-0.5">{meta || '—'}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <LeadStatusBadge status={lead.lead_statuses} />
        <p className="text-xs text-gray-400">{formatDate(lead.created_at)}</p>
      </div>
    </div>
  )
}

// ── Quick actions ─────────────────────────────────────────────────────────────

const quickActions = [
  { label: 'Add New Lead',   icon: Plus,  description: 'Create a new lead record',  color: 'text-blue-600',   bg: 'bg-blue-50',   border: 'border-blue-100',   hover: 'hover:bg-blue-100'   },
  { label: 'Add Follow-Up',  icon: Bell,  description: 'Schedule a follow-up',      color: 'text-amber-600',  bg: 'bg-amber-50',  border: 'border-amber-100',  hover: 'hover:bg-amber-100'  },
  { label: 'Manage Sources', icon: Globe, description: 'Configure lead sources',    color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100', hover: 'hover:bg-violet-100' },
]

// ── Main component ────────────────────────────────────────────────────────────

export default function Dashboard({ session }) {
  const navigate = useNavigate()
  const email    = session?.user?.email ?? ''
  const username = email ? email.split('@')[0] : ''

  const [loading,          setLoading]          = useState(true)
  const [kpis,             setKpis]             = useState({ activeLeads: 0, pendingFUs: 0, todayFUs: 0, closedLeads: 0, overdueCount: 0 })
  const [kpisError,        setKpisError]        = useState(null)
  const [todayFUList,      setTodayFUList]      = useState([])
  const [todayFUsError,    setTodayFUsError]    = useState(null)
  const [recentLeads,      setRecentLeads]      = useState([])
  const [recentLeadsError, setRecentLeadsError] = useState(null)
  const [showModal,        setShowModal]        = useState(false)
  const [successMsg,       setSuccessMsg]       = useState('')

  const fetchDashboard = useCallback(async () => {
    setLoading(true)

    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
    const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999)

    const [
      activeLeadsRes,
      pendingFUsRes,
      todayFUsRes,
      closedLeadsRes,
      recentLeadsRes,
    ] = await Promise.all([

      // KPI A: active leads count (head query — no rows returned, just count)
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true),

      // KPI B: pending + overdue follow-ups — fetch null completed_at, filter in JS
      supabase
        .from('follow_ups')
        .select('id, status, completed_at, scheduled_at')
        .is('completed_at', null),

      // KPI C + Today's list: follow-ups scheduled within today's date range
      supabase
        .from('follow_ups')
        .select(`
          id, lead_id, scheduled_at, status, completed_at, remarks,
          leads!lead_id ( id, lead_code, full_name, company_name )
        `)
        .gte('scheduled_at', todayStart.toISOString())
        .lte('scheduled_at', todayEnd.toISOString())
        .order('scheduled_at', { ascending: true }),

      // KPI D: closed leads — join status, filter is_closed in JS
      supabase
        .from('leads')
        .select('id, lead_statuses!status_id ( id, is_closed )'),

      // Recent leads: last 5 with source + status joins
      supabase
        .from('leads')
        .select(`
          id, lead_code, full_name, company_name, created_at,
          lead_sources!lead_source_id ( id, name ),
          lead_statuses!status_id ( id, name, color, is_closed )
        `)
        .order('created_at', { ascending: false })
        .limit(5),
    ])

    // ── Compute KPIs ────────────────────────────────────────────────────────
    const activeLeads = activeLeadsRes.count ?? 0

    const now = new Date()

    const pendingFUs = pendingFUsRes.error
      ? 0
      : pendingFUsRes.data.filter(fu => fu.status?.toLowerCase() !== 'completed').length

    const overdueCount = pendingFUsRes.error
      ? 0
      : pendingFUsRes.data.filter(fu =>
          fu.status?.toLowerCase() !== 'completed' &&
          new Date(fu.scheduled_at) < now
        ).length

    const todayFUs = todayFUsRes.error ? 0 : todayFUsRes.data.length

    const closedLeads = closedLeadsRes.error
      ? 0
      : closedLeadsRes.data.filter(l => l.lead_statuses?.is_closed === true).length

    setKpis({ activeLeads, pendingFUs, todayFUs, closedLeads, overdueCount })
    setKpisError(activeLeadsRes.error?.message ?? closedLeadsRes.error?.message ?? null)

    // ── Today's follow-ups ───────────────────────────────────────────────────
    setTodayFUList(todayFUsRes.error ? [] : todayFUsRes.data)
    setTodayFUsError(todayFUsRes.error?.message ?? null)

    // ── Recent leads ─────────────────────────────────────────────────────────
    setRecentLeads(recentLeadsRes.error ? [] : recentLeadsRes.data)
    setRecentLeadsError(recentLeadsRes.error?.message ?? null)

    setLoading(false)
  }, [])

  useEffect(() => { fetchDashboard() }, [fetchDashboard])

  function handleLeadAdded() {
    setShowModal(false)
    fetchDashboard()
    setSuccessMsg('Lead added successfully.')
    setTimeout(() => setSuccessMsg(''), 3000)
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const kpiCards = [
    { label: 'Active Leads',        value: kpis.activeLeads,  icon: Users2,        color: 'text-blue-600',    bg: 'bg-blue-50'    },
    { label: 'Pending Follow-Ups',  value: kpis.pendingFUs,   icon: CalendarClock, color: 'text-amber-600',   bg: 'bg-amber-50'   },
    { label: "Today's Follow-Ups",  value: kpis.todayFUs,     icon: Bell,          color: 'text-violet-600',  bg: 'bg-violet-50'  },
    { label: 'Overdue Follow-Ups',  value: kpis.overdueCount, icon: Clock,         color: 'text-rose-600',    bg: 'bg-rose-50'    },
    { label: 'Closed Leads',        value: kpis.closedLeads,  icon: CheckCircle2,  color: 'text-emerald-600', bg: 'bg-emerald-50' },
  ]

  return (
    <div className="space-y-6">

      {/* Welcome area */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-5">
        <h2 className="text-lg font-bold text-gray-900">Office Leads CRM</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Track leads, manage follow-ups, and monitor your pipeline.
        </p>
        {username && (
          <p className="text-xs text-gray-400 mt-2">
            Welcome back, <span className="font-medium text-gray-500">{username}</span>.
          </p>
        )}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 flex items-center gap-4"
          >
            <div className={`${bg} ${color} rounded-lg p-2.5 shrink-0`}>
              <Icon size={18} />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 leading-none">
                {loading
                  ? <span className="text-gray-300 text-xl">—</span>
                  : value}
              </p>
              <p className="text-xs text-gray-500 mt-1 leading-tight">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* KPI-level error (only shown when KPI queries fail) */}
      {kpisError && !loading && (
        <div className="flex items-start gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600 leading-snug">
            Could not load all KPI counts: {kpisError}
          </p>
        </div>
      )}

      {/* Today's Follow-Ups */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-semibold text-gray-800">Today's Follow-Ups</h3>
            {!loading && !todayFUsError && (
              <span className="text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium">
                {todayFUList.length} {todayFUList.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
        </div>

        {loading && <SectionLoading text="Loading follow-ups…" />}
        {!loading && todayFUsError && <SectionError message={todayFUsError} />}
        {!loading && !todayFUsError && todayFUList.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
              <InboxIcon size={18} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500">No follow-ups scheduled for today.</p>
            <p className="text-xs text-gray-400 mt-1">Open a lead to add a follow-up and keep the pipeline moving.</p>
            <button
              onClick={() => navigate('/leads')}
              className="mt-3 text-xs font-medium text-blue-600 hover:underline"
            >
              Go to Leads
            </button>
          </div>
        )}
        {!loading && !todayFUsError && todayFUList.length > 0 && (
          <div className="divide-y divide-gray-100">
            {todayFUList.map((fu) => (
              <TodayFUItem
                key={fu.id}
                fu={fu}
                onClick={() => fu.lead_id && navigate(`/leads/${fu.lead_id}`)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Bottom row: Recent Leads + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Leads */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <h3 className="text-sm font-semibold text-gray-800">Recent Leads</h3>
              {!loading && !recentLeadsError && (
                <span className="text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium">
                  {recentLeads.length} {recentLeads.length === 1 ? 'lead' : 'leads'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {successMsg && (
                <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                  <CheckCircle size={12} />
                  {successMsg}
                </span>
              )}
              <button
                onClick={() => navigate('/leads')}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline transition-colors"
              >
                View All
              </button>
            </div>
          </div>

          {loading && <SectionLoading text="Loading leads…" />}
          {!loading && recentLeadsError && <SectionError message={recentLeadsError} />}
          {!loading && !recentLeadsError && recentLeads.length === 0 && (
            <SectionEmpty text="No recent leads yet." />
          )}
          {!loading && !recentLeadsError && recentLeads.length > 0 && (
            <div className="divide-y divide-gray-100">
              {recentLeads.map((lead) => (
                <RecentLeadRow
                  key={lead.id}
                  lead={lead}
                  onClick={() => navigate(`/leads/${lead.id}`)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-800">Quick Actions</h3>
          </div>
          <div className="p-3 space-y-2">
            {quickActions.map(({ label, icon: Icon, description, color, bg, border, hover }) => (
              <button
                key={label}
                onClick={() => label === 'Add New Lead' && setShowModal(true)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg border ${border} ${bg} ${hover} transition-colors text-left`}
              >
                <div className={`${color} shrink-0`}>
                  <Icon size={16} />
                </div>
                <div>
                  <p className={`text-xs font-semibold ${color}`}>{label}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">{description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Add Lead Modal */}
      {showModal && (
        <AddLeadModal
          onClose={() => setShowModal(false)}
          onSuccess={handleLeadAdded}
        />
      )}

    </div>
  )
}
