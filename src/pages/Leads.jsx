import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  InboxIcon,
  AlertCircle,
  Loader2,
  CheckCircle,
  Bell,
  X,
  Clock,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import AddLeadModal from '../components/AddLeadModal'

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function cell(value) {
  return value ?? '—'
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TableLoading() {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-gray-400">
      <Loader2 size={18} className="animate-spin" />
      <span className="text-sm">Loading leads…</span>
    </div>
  )
}

function TableError({ message }) {
  return (
    <div className="flex items-start gap-2.5 mx-5 my-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
      <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
      <p className="text-xs text-red-600 leading-snug">{message}</p>
    </div>
  )
}

function TableEmpty() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
        <InboxIcon size={20} className="text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-500">No leads found.</p>
      <p className="text-xs text-gray-400 mt-1">Add your first lead to get started.</p>
    </div>
  )
}

function TableSearchEmpty() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
        <Search size={20} className="text-gray-400" />
      </div>
      <p className="text-sm font-medium text-gray-500">No leads match your current search or filters.</p>
      <p className="text-xs text-gray-400 mt-1">Try adjusting your search or clearing the filters.</p>
    </div>
  )
}

const inputBase =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'focus:ring-2 focus:ring-blue-50 focus:border-blue-400 border-gray-200'
const inputError =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'border-red-400 focus:ring-2 focus:ring-red-50'

// ── Quick Follow-up modal ─────────────────────────────────────────────────────

function QuickFollowUpModal({ lead, onClose, onSuccess }) {
  const [scheduledAt,  setScheduledAt]  = useState('')
  const [remarks,      setRemarks]      = useState('')
  const [scheduledErr, setScheduledErr] = useState('')
  const [submitError,  setSubmitError]  = useState('')
  const [saving,       setSaving]       = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!scheduledAt) {
      setScheduledErr('Scheduled date & time is required.')
      return
    }
    setSaving(true)
    setSubmitError('')
    const payload = {
      lead_id:      lead.id,
      scheduled_at: new Date(scheduledAt).toISOString(),
    }
    if (remarks.trim()) payload.remarks = remarks.trim()
    const { error } = await supabase.from('follow_ups').insert(payload)
    setSaving(false)
    if (error) { setSubmitError(error.message); return }
    onSuccess()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-800">Add Follow-up</h2>
            <p className="text-xs text-gray-400 mt-0.5">{lead.full_name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded disabled:opacity-50"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="px-6 py-5 space-y-4">

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Scheduled Date & Time <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => { setScheduledAt(e.target.value); if (scheduledErr) setScheduledErr('') }}
              className={scheduledErr ? inputError : inputBase}
              autoFocus
            />
            {scheduledErr && <p className="text-xs text-red-500 mt-1">{scheduledErr}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Remarks</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add any notes about this follow-up…"
              rows={3}
              className={inputBase + ' resize-none'}
            />
          </div>

          {submitError && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-600 leading-snug">{submitError}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Saving…' : 'Save Follow-up'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  if (!status) return <span className="text-gray-400">—</span>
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

function SortIcon({ field, sortField, sortDirection }) {
  if (sortField !== field) return <ArrowUpDown size={11} className="text-gray-300 shrink-0" />
  return sortDirection === 'desc'
    ? <ChevronDown size={11} className="text-blue-500 shrink-0" />
    : <ChevronUp   size={11} className="text-blue-500 shrink-0" />
}

function LeadsTable({ leads, onRowClick, onAddFollowUp, sortField, sortDirection, onSort }) {
  const thBase = 'px-5 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap'
  const thPlain = thBase + ' text-gray-500'
  const thSort  = thBase + ' text-gray-500 cursor-pointer select-none hover:text-gray-700 hover:bg-gray-100/60 transition-colors'
  const thActive = thBase + ' text-blue-600 cursor-pointer select-none hover:bg-gray-100/60 transition-colors'

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50/60">
            <th className={thPlain}>Lead Code</th>
            <th className={thPlain}>Name</th>
            <th className={thPlain}>Company</th>
            <th className={thPlain}>Mobile</th>
            <th className={thPlain}>Email</th>
            <th className={thPlain}>Source</th>
            <th className={thPlain}>Status</th>
            <th
              className={sortField === 'last_activity_at' ? thActive : thSort}
              onClick={() => onSort('last_activity_at')}
            >
              <span className="inline-flex items-center gap-1">
                Last Activity
                <SortIcon field="last_activity_at" sortField={sortField} sortDirection={sortDirection} />
              </span>
            </th>
            <th
              className={sortField === 'created_at' ? thActive : thSort}
              onClick={() => onSort('created_at')}
            >
              <span className="inline-flex items-center gap-1">
                Created
                <SortIcon field="created_at" sortField={sortField} sortDirection={sortDirection} />
              </span>
            </th>
            <th className={thPlain}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {leads.map((lead) => (
            <tr
              key={lead.id}
              onClick={() => onRowClick(lead.id)}
              className="hover:bg-gray-50/70 transition-colors cursor-pointer"
            >
              <td className="px-5 py-3 text-gray-500 whitespace-nowrap font-mono text-xs">
                {cell(lead.lead_code)}
              </td>
              <td className="px-5 py-3 font-medium text-gray-800 whitespace-nowrap">
                {cell(lead.full_name)}
              </td>
              <td className="px-5 py-3 text-gray-500 whitespace-nowrap">
                {cell(lead.company_name)}
              </td>
              <td className="px-5 py-3 text-gray-500 whitespace-nowrap">
                {cell(lead.mobile_number)}
              </td>
              <td className="px-5 py-3 text-gray-500 whitespace-nowrap">
                {cell(lead.email)}
              </td>
              <td className="px-5 py-3 text-gray-500 whitespace-nowrap text-xs">
                {lead.lead_sources?.name ?? '—'}
              </td>
              <td className="px-5 py-3 whitespace-nowrap">
                <StatusBadge status={lead.lead_statuses} />
              </td>
              <td className="px-5 py-3 text-gray-400 whitespace-nowrap text-xs">
                {formatDate(lead.last_activity_at)}
              </td>
              <td className="px-5 py-3 text-gray-400 whitespace-nowrap text-xs">
                {formatDate(lead.created_at)}
              </td>
              <td className="px-5 py-3 whitespace-nowrap">
                <button
                  onClick={(e) => { e.stopPropagation(); onAddFollowUp(lead) }}
                  className="flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg hover:bg-amber-100 transition-colors"
                >
                  <Bell size={11} />
                  Follow-up
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Leads() {
  const navigate = useNavigate()

  const [leads,      setLeads]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal,  setShowModal]  = useState(false)
  const [successMsg, setSuccessMsg] = useState('')

  // Quick follow-up
  const [quickFUOpen,        setQuickFUOpen]        = useState(false)
  const [selectedLeadForFU,  setSelectedLeadForFU]  = useState(null)
  const [quickFUSuccessMsg,  setQuickFUSuccessMsg]  = useState('')

  // Filters
  const [statusFilter,        setStatusFilter]        = useState('')
  const [sourceFilter,        setSourceFilter]        = useState('')
  const [statusOptions,       setStatusOptions]       = useState([])
  const [sourceOptions,       setSourceOptions]       = useState([])
  const [filterOptionsLoading,setFilterOptionsLoading]= useState(true)
  const [filterOptionsError,  setFilterOptionsError]  = useState('')

  // Sort
  const [sortField,     setSortField]     = useState('last_activity_at')
  const [sortDirection, setSortDirection] = useState('desc')

  // Overdue toggle
  const [overdueOnly,    setOverdueOnly]    = useState(false)
  const [overdueLeadIds, setOverdueLeadIds] = useState(new Set())
  const [overdueLoading, setOverdueLoading] = useState(true)
  const [overdueError,   setOverdueError]   = useState('')

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error } = await supabase
      .from('leads')
      .select(`
        id, lead_code, full_name, company_name, mobile_number, email,
        created_at, last_activity_at,
        lead_source_id, status_id,
        lead_sources!lead_source_id ( id, name ),
        lead_statuses!status_id ( id, name, color )
      `)
      .order('last_activity_at', { ascending: false })
      .limit(100)

    if (error) {
      setError(error.message)
    } else {
      setLeads(data)
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    fetchLeads()
  }, [fetchLeads])

  useEffect(() => {
    async function loadFilterOptions() {
      setFilterOptionsLoading(true)
      setFilterOptionsError('')
      const [statusRes, sourceRes] = await Promise.all([
        supabase.from('lead_statuses').select('id, name, color, sort_order').order('sort_order', { ascending: true }).order('name', { ascending: true }),
        supabase.from('lead_sources').select('id, name').eq('is_active', true).order('name', { ascending: true }),
      ])
      if (statusRes.error || sourceRes.error) {
        setFilterOptionsError(statusRes.error?.message ?? sourceRes.error?.message)
      } else {
        setStatusOptions(statusRes.data)
        setSourceOptions(sourceRes.data)
      }
      setFilterOptionsLoading(false)
    }
    loadFilterOptions()
  }, [])

  useEffect(() => {
    async function loadOverdueFollowUps() {
      setOverdueLoading(true)
      setOverdueError('')
      const now = new Date().toISOString()
      const { data, error } = await supabase
        .from('follow_ups')
        .select('lead_id, scheduled_at, status, completed_at')
        .is('completed_at', null)
        .lt('scheduled_at', now)
      if (error) {
        setOverdueError(error.message)
      } else {
        const ids = new Set(
          data
            .filter((fu) => fu.status?.toLowerCase() !== 'completed')
            .map((fu) => fu.lead_id)
        )
        setOverdueLeadIds(ids)
      }
      setOverdueLoading(false)
    }
    loadOverdueFollowUps()
  }, [])

  // Intermediate: search + source applied, status NOT yet applied (used for chip counts)
  const leadsAfterSearchAndSource = useMemo(() => {
    let result = leads
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase()
      result = result.filter((lead) =>
        [
          lead.lead_code,
          lead.full_name,
          lead.company_name,
          lead.mobile_number,
          lead.email,
          lead.lead_sources?.name,
          lead.lead_statuses?.name,
        ].some((field) => field?.toLowerCase().includes(term))
      )
    }
    if (sourceFilter) result = result.filter((lead) => lead.lead_source_id === sourceFilter)
    return result
  }, [leads, searchTerm, sourceFilter])

  // Step B: apply status filter
  const leadsAfterStatus = useMemo(() => {
    if (!statusFilter) return leadsAfterSearchAndSource
    return leadsAfterSearchAndSource.filter((lead) => lead.status_id === statusFilter)
  }, [leadsAfterSearchAndSource, statusFilter])

  // Step C: apply overdue filter
  const leadsAfterOverdue = useMemo(() => {
    if (!overdueOnly) return leadsAfterStatus
    return leadsAfterStatus.filter((lead) => overdueLeadIds.has(lead.id))
  }, [leadsAfterStatus, overdueOnly, overdueLeadIds])

  // Step D: sort (final rendered rows)
  const filteredLeads = useMemo(() => {
    return [...leadsAfterOverdue].sort((a, b) => {
      const aVal = new Date(a[sortField]).getTime() || 0
      const bVal = new Date(b[sortField]).getTime() || 0
      return sortDirection === 'desc' ? bVal - aVal : aVal - bVal
    })
  }, [leadsAfterOverdue, sortField, sortDirection])

  // Status chips: ordered by statusOptions, only show statuses with count > 0
  const statusChips = useMemo(() => {
    if (statusOptions.length === 0) return []
    const countMap = {}
    leadsAfterSearchAndSource.forEach((lead) => {
      if (lead.status_id) countMap[lead.status_id] = (countMap[lead.status_id] || 0) + 1
    })
    return statusOptions
      .map((s) => ({ ...s, count: countMap[s.id] || 0 }))
      .filter((s) => s.count > 0)
  }, [leadsAfterSearchAndSource, statusOptions])

  function handleSort(field) {
    if (sortField === field) {
      setSortDirection((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  function handleQuickFUSuccess() {
    const name = selectedLeadForFU?.full_name ?? 'Lead'
    setQuickFUOpen(false)
    setSelectedLeadForFU(null)
    setQuickFUSuccessMsg(`Follow-up added successfully for ${name}.`)
    setTimeout(() => setQuickFUSuccessMsg(''), 3000)
  }

  function handleLeadAdded() {
    setShowModal(false)
    fetchLeads()
    setSuccessMsg('Lead added successfully.')
    setTimeout(() => setSuccessMsg(''), 3000)
  }

  const showLoading     = loading
  const showError       = !loading && !!error
  const showEmpty       = !loading && !error && leads.length === 0
  const showSearchEmpty = !loading && !error && leads.length > 0 && filteredLeads.length === 0
  const showTable       = !loading && !error && filteredLeads.length > 0

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5">

      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Leads</h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage and track all leads</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shrink-0"
        >
          <Plus size={15} />
          Add Lead
        </button>
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">

        {/* Card header: search + filters + count + success badge */}
        <div className="px-5 py-4 border-b border-gray-100 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[180px] flex-1 max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search leads…"
                className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-colors"
              />
            </div>
            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              disabled={filterOptionsLoading || !!filterOptionsError}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-colors disabled:opacity-50"
            >
              <option value="">{filterOptionsLoading ? 'Loading…' : 'All Statuses'}</option>
              {statusOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {/* Source filter */}
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              disabled={filterOptionsLoading || !!filterOptionsError}
              className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-colors disabled:opacity-50"
            >
              <option value="">{filterOptionsLoading ? 'Loading…' : 'All Sources'}</option>
              {sourceOptions.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            {/* Overdue Only toggle */}
            <button
              onClick={() => setOverdueOnly((v) => !v)}
              disabled={overdueLoading || !!overdueError}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 ${
                overdueOnly
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
              }`}
            >
              {overdueLoading
                ? <Loader2 size={11} className="animate-spin" />
                : <Clock size={11} />
              }
              Overdue Only
            </button>
            {/* Clear Filters */}
            {(statusFilter || sourceFilter || overdueOnly) && (
              <button
                onClick={() => { setStatusFilter(''); setSourceFilter(''); setOverdueOnly(false) }}
                className="text-xs text-gray-500 hover:text-gray-700 hover:underline font-medium shrink-0"
              >
                Clear Filters
              </button>
            )}
            {/* Right: success + count */}
            <div className="flex items-center gap-3 ml-auto shrink-0">
              {(successMsg || quickFUSuccessMsg) && (
                <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                  <CheckCircle size={12} />
                  {successMsg || quickFUSuccessMsg}
                </span>
              )}
              {!loading && !error && (
                <span className="text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium whitespace-nowrap">
                  {filteredLeads.length} {filteredLeads.length === 1 ? 'lead' : 'leads'}
                </span>
              )}
            </div>
          </div>
          {/* Filter options error */}
          {filterOptionsError && (
            <div className="flex items-center gap-1.5 text-xs text-red-600">
              <AlertCircle size={12} className="shrink-0" />
              Could not load filter options: {filterOptionsError}
            </div>
          )}
          {/* Overdue fetch error */}
          {overdueError && (
            <div className="flex items-center gap-1.5 text-xs text-red-600">
              <AlertCircle size={12} className="shrink-0" />
              Could not load overdue follow-up data: {overdueError}
            </div>
          )}
        </div>

        {/* Status summary chips — hidden when loading, error, or no leads at all */}
        {!loading && !error && leads.length > 0 && (
          <div className="px-5 py-2.5 border-b border-gray-100 flex flex-wrap items-center gap-1.5">
            {/* All chip */}
            <button
              onClick={() => setStatusFilter('')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                statusFilter === ''
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
              }`}
            >
              All
              <span className={`text-[10px] font-semibold px-1.5 py-px rounded-full ${
                statusFilter === '' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-500'
              }`}>
                {leadsAfterSearchAndSource.length}
              </span>
            </button>

            {/* Per-status chips */}
            {statusChips.map((chip) => {
              const isActive = statusFilter === chip.id
              return (
                <button
                  key={chip.id}
                  onClick={() => setStatusFilter(isActive ? '' : chip.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                    chip.color ? '' : isActive
                      ? 'bg-gray-700 text-white border-gray-700'
                      : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'
                  }`}
                  style={chip.color ? {
                    backgroundColor: isActive ? chip.color : chip.color + '18',
                    color: isActive ? '#fff' : chip.color,
                    borderColor: chip.color + '55',
                  } : undefined}
                >
                  {chip.name}
                  <span
                    className="text-[10px] font-semibold px-1.5 py-px rounded-full"
                    style={chip.color ? {
                      backgroundColor: isActive ? 'rgba(255,255,255,0.25)' : chip.color + '28',
                      color: isActive ? '#fff' : chip.color,
                    } : undefined}
                  >
                    {chip.count}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {showLoading     && <TableLoading />}
        {showError       && <TableError message={error} />}
        {showEmpty       && <TableEmpty />}
        {showSearchEmpty && <TableSearchEmpty />}
        {showTable       && <LeadsTable leads={filteredLeads} onRowClick={(id) => navigate(`/leads/${id}`)} onAddFollowUp={(lead) => { setSelectedLeadForFU(lead); setQuickFUOpen(true) }} sortField={sortField} sortDirection={sortDirection} onSort={handleSort} />}

      </div>

      {/* Quick Follow-up Modal */}
      {quickFUOpen && selectedLeadForFU && (
        <QuickFollowUpModal
          lead={selectedLeadForFU}
          onClose={() => { setQuickFUOpen(false); setSelectedLeadForFU(null) }}
          onSuccess={handleQuickFUSuccess}
        />
      )}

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
