import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Bell, AlertCircle, Loader2, X, CheckCircle, Pencil, UserPlus, Calendar, Clock } from 'lucide-react'
import { supabase } from '../lib/supabase'

// ── Formatters ────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function cell(value) {
  return value ?? '—'
}

// ── Shared small components ───────────────────────────────────────────────────

function BackLink({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
    >
      <ArrowLeft size={15} />
      Back to Leads
    </button>
  )
}

function InfoField({ label, value }) {
  return (
    <div>
      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
        {label}
      </p>
      <p className="text-sm text-gray-700">{value}</p>
    </div>
  )
}

const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
}

function StatusBadge({ status }) {
  const cls = STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-600 border-gray-200'
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${cls}`}>
      {status}
    </span>
  )
}

// ── Follow-up list item ───────────────────────────────────────────────────────

function isPending(fu) {
  return !fu.completed_at && fu.status?.toLowerCase() !== 'completed'
}

function FollowUpItem({ fu, onMarkComplete, completing, highlighted }) {
  const pending = isPending(fu)

  return (
    <div className={`px-5 py-4 transition-all duration-500 ${
      highlighted ? 'ring-2 ring-inset ring-blue-200 bg-blue-50/50' : (!pending ? 'bg-emerald-50/30' : '')
    }`}>
      <div className="flex items-center gap-2 mb-1.5">
        <p className={`text-sm font-medium flex-1 ${pending ? 'text-gray-800' : 'text-gray-500'}`}>
          {formatDateTime(fu.scheduled_at)}
        </p>
        <StatusBadge status={fu.status} />
        {pending && (
          <button
            onClick={onMarkComplete}
            disabled={completing}
            className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
          >
            {completing ? 'Saving…' : 'Mark Complete'}
          </button>
        )}
      </div>
      <p className={`text-sm leading-snug ${pending ? 'text-gray-600' : 'text-gray-400'}`}>
        {fu.remarks
          ? fu.remarks
          : <span className="italic">No remarks</span>}
      </p>
      {fu.completed_at && (
        <p className="text-xs text-emerald-600 font-medium mt-1.5">
          Completed: {formatDateTime(fu.completed_at)}
        </p>
      )}
    </div>
  )
}

// ── Follow-up modal ───────────────────────────────────────────────────────────

const EMPTY_FU_FORM = { scheduled_at: '', remarks: '' }

const inputBase =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'focus:ring-2 focus:ring-blue-50 focus:border-blue-400 border-gray-200'
const inputError =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'border-red-400 focus:ring-2 focus:ring-red-50'
const selectBase =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors bg-white ' +
  'focus:ring-2 focus:ring-blue-50 focus:border-blue-400 border-gray-200'
const selectError =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors bg-white ' +
  'border-red-400 focus:ring-2 focus:ring-red-50'

function FollowUpModal({ leadId, onClose, onSuccess }) {
  const [form, setForm] = useState(EMPTY_FU_FORM)
  const [scheduledErr, setScheduledErr] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (name === 'scheduled_at' && scheduledErr) setScheduledErr('')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    if (!form.scheduled_at) {
      setScheduledErr('Scheduled date & time is required.')
      return
    }

    setSaving(true)
    setSubmitError('')

    const payload = {
      lead_id: leadId,
      scheduled_at: new Date(form.scheduled_at).toISOString(),
    }
    if (form.remarks.trim()) payload.remarks = form.remarks.trim()

    const { error } = await supabase.from('follow_ups').insert(payload)

    setSaving(false)

    if (error) {
      setSubmitError(error.message)
      return
    }

    onSuccess()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-800">Add Follow-up</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="px-6 py-5 space-y-4">

          {/* Scheduled date & time */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Scheduled Date & Time <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              name="scheduled_at"
              value={form.scheduled_at}
              onChange={handleChange}
              className={scheduledErr ? inputError : inputBase}
              autoFocus
            />
            {scheduledErr && (
              <p className="text-xs text-red-500 mt-1">{scheduledErr}</p>
            )}
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Remarks</label>
            <textarea
              name="remarks"
              value={form.remarks}
              onChange={handleChange}
              placeholder="Add any notes about this follow-up…"
              rows={3}
              className={inputBase + ' resize-none'}
            />
          </div>

          {/* Submit error */}
          {submitError && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-600 leading-snug">{submitError}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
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

// ── Edit Lead modal ───────────────────────────────────────────────────────────

function EditLeadModal({ lead, onClose, onSuccess }) {
  const [form, setForm] = useState({
    full_name: lead.full_name ?? '',
    company_name: lead.company_name ?? '',
    mobile_number: lead.mobile_number ?? '',
    email: lead.email ?? '',
    notes: lead.notes ?? '',
  })
  const [sourceId, setSourceId] = useState(lead.lead_source_id ?? '')
  const [statusId, setStatusId] = useState(lead.status_id ?? '')

  const [nameError, setNameError] = useState('')
  const [mobileError, setMobileError] = useState('')
  const [sourceError, setSourceError] = useState('')
  const [statusError, setStatusError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving, setSaving] = useState(false)

  const [leadSources, setLeadSources] = useState([])
  const [leadStatuses, setLeadStatuses] = useState([])
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [optionsError, setOptionsError] = useState('')

  useEffect(() => {
    async function loadOptions() {
      setOptionsLoading(true)
      setOptionsError('')
      const [sourcesRes, statusesRes] = await Promise.all([
        supabase.from('lead_sources').select('id, name').eq('is_active', true).order('name', { ascending: true }),
        supabase.from('lead_statuses').select('id, name, color, sort_order').order('sort_order', { ascending: true }).order('name', { ascending: true }),
      ])
      if (sourcesRes.error || statusesRes.error) {
        setOptionsError(sourcesRes.error?.message ?? statusesRes.error?.message)
      } else {
        setLeadSources(sourcesRes.data)
        setLeadStatuses(statusesRes.data)
      }
      setOptionsLoading(false)
    }
    loadOptions()
  }, [])

  function handleChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (name === 'full_name' && nameError) setNameError('')
    if (name === 'mobile_number' && mobileError) setMobileError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    let hasError = false
    if (!form.full_name.trim()) { setNameError('Full Name is required.'); hasError = true }
    if (!form.mobile_number.trim()) { setMobileError('Mobile Number is required.'); hasError = true }
    if (!sourceId) { setSourceError('Lead Source is required.'); hasError = true }
    if (!statusId) { setStatusError('Lead Status is required.'); hasError = true }
    if (hasError) return

    setSaving(true)
    setSubmitError('')

    const payload = {
      full_name: form.full_name.trim(),
      mobile_number: form.mobile_number.trim(),
      lead_source_id: sourceId,
      status_id: statusId,
      updated_at: new Date().toISOString(),
      company_name: form.company_name.trim() || null,
      email: form.email.trim() || null,
      notes: form.notes.trim() || null,
    }

    const { error } = await supabase.from('leads').update(payload).eq('id', lead.id)

    setSaving(false)

    if (error) {
      setSubmitError(error.message)
      return
    }

    onSuccess()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-md flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <h2 className="text-sm font-semibold text-gray-800">Edit Lead</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form — scrollable */}
        <form onSubmit={handleSubmit} noValidate className="overflow-y-auto px-6 py-5 space-y-4">

          {optionsError && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-600 leading-snug">Could not load options: {optionsError}</p>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="full_name"
              value={form.full_name}
              onChange={handleChange}
              className={nameError ? inputError : inputBase}
              autoFocus
            />
            {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
          </div>

          {/* Company Name */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Company Name</label>
            <input
              type="text"
              name="company_name"
              value={form.company_name}
              onChange={handleChange}
              className={inputBase}
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="mobile_number"
              value={form.mobile_number}
              onChange={handleChange}
              className={mobileError ? inputError : inputBase}
            />
            {mobileError && <p className="text-xs text-red-500 mt-1">{mobileError}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              className={inputBase}
            />
          </div>

          {/* Lead Source */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Lead Source <span className="text-red-500">*</span>
            </label>
            {optionsLoading ? (
              <div className="flex items-center gap-2 py-2 text-gray-400">
                <Loader2 size={13} className="animate-spin" />
                <span className="text-xs">Loading options…</span>
              </div>
            ) : (
              <select
                value={sourceId}
                onChange={(e) => { setSourceId(e.target.value); if (sourceError) setSourceError('') }}
                className={sourceError ? selectError : selectBase}
              >
                <option value="">Select lead source</option>
                {leadSources.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}
            {sourceError && <p className="text-xs text-red-500 mt-1">{sourceError}</p>}
          </div>

          {/* Lead Status */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Lead Status <span className="text-red-500">*</span>
            </label>
            {optionsLoading ? (
              <div className="flex items-center gap-2 py-2 text-gray-400">
                <Loader2 size={13} className="animate-spin" />
                <span className="text-xs">Loading options…</span>
              </div>
            ) : (
              <select
                value={statusId}
                onChange={(e) => { setStatusId(e.target.value); if (statusError) setStatusError('') }}
                className={statusError ? selectError : selectBase}
              >
                <option value="">Select lead status</option>
                {leadStatuses.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}
            {statusError && <p className="text-xs text-red-500 mt-1">{statusError}</p>}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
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

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || optionsLoading || !!optionsError}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

// ── Activity Timeline helpers + sub-component ─────────────────────────────────

function remarksPreview(text, max = 80) {
  if (!text) return ''
  const t = text.trim()
  return t.length > max ? t.slice(0, max) + '…' : t
}

function tsMs(iso) {
  if (!iso) return null
  const t = new Date(iso).getTime()
  return isNaN(t) ? null : t
}

function nearlyEqual(a, b, threshold = 1000) {
  if (a == null || b == null) return false
  return Math.abs(a - b) < threshold
}

const TIMELINE_CONFIG = {
  lead_created: { icon: UserPlus, dotBg: 'bg-blue-50', iconColor: 'text-blue-500' },
  followup_added: { icon: Bell, dotBg: 'bg-amber-50', iconColor: 'text-amber-500' },
  followup_scheduled: { icon: Calendar, dotBg: 'bg-indigo-50', iconColor: 'text-indigo-400' },
  followup_completed: { icon: CheckCircle, dotBg: 'bg-emerald-50', iconColor: 'text-emerald-500' },
  lead_updated: { icon: Pencil, dotBg: 'bg-gray-100', iconColor: 'text-gray-500' },
  lead_touched: { icon: Clock, dotBg: 'bg-gray-100', iconColor: 'text-gray-400' },
}

function TimelineItem({ event, isLast }) {
  const cfg = TIMELINE_CONFIG[event.type] ?? TIMELINE_CONFIG.lead_touched
  const Icon = cfg.icon
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center shrink-0 mt-0.5">
        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${cfg.dotBg}`}>
          <Icon size={13} className={cfg.iconColor} />
        </div>
        {!isLast && <div className="w-px flex-1 min-h-[16px] bg-gray-100 mt-1" />}
      </div>
      <div className={`min-w-0 ${!isLast ? 'pb-4' : ''}`}>
        <p className="text-sm font-medium text-gray-800 leading-snug">{event.title}</p>
        {event.subtitle && (
          <p className="text-xs text-gray-500 mt-0.5 leading-snug">{event.subtitle}</p>
        )}
        <p className="text-[11px] text-gray-400 mt-1">{formatDateTime(event.at)}</p>
      </div>
    </div>
  )
}

// ── Next Follow-up card ───────────────────────────────────────────────────────

function fuClassify(fu) {
  const now = new Date()
  const scheduled = new Date(fu.scheduled_at)
  if (scheduled < now) return 'overdue'
  if (
    scheduled.getFullYear() === now.getFullYear() &&
    scheduled.getMonth() === now.getMonth() &&
    scheduled.getDate() === now.getDate()
  ) return 'due_today'
  return 'upcoming'
}

const FU_CARD_STYLES = {
  overdue: { card: 'border-rose-200  bg-rose-50/70', badge: 'bg-rose-100  text-rose-700  border-rose-200', label: 'Overdue' },
  due_today: { card: 'border-amber-200 bg-amber-50/70', badge: 'bg-amber-100 text-amber-700 border-amber-200', label: 'Due Today' },
  upcoming: { card: 'border-sky-200   bg-sky-50/50', badge: 'bg-sky-100   text-sky-700   border-sky-200', label: 'Upcoming' },
}

function NextFollowUpCard({ followUpsLoading, followUpsError, nextPendingFollowUp, completingId, onMarkComplete, onAddFollowUp }) {
  if (followUpsLoading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 flex items-center gap-2 text-gray-400">
        <Loader2 size={14} className="animate-spin shrink-0" />
        <span className="text-sm">Checking next follow-up…</span>
      </div>
    )
  }
  if (followUpsError) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4">
        <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600 leading-snug">
            Could not load follow-up summary: {followUpsError}
          </p>
        </div>
      </div>
    )
  }
  if (!nextPendingFollowUp) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-gray-700">No pending follow-ups</p>
          <p className="text-xs text-gray-400 mt-0.5">This lead has no upcoming follow-ups scheduled.</p>
        </div>
        <button
          onClick={onAddFollowUp}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors shrink-0"
        >
          <Bell size={12} />
          Add Follow-up
        </button>
      </div>
    )
  }

  const cls = fuClassify(nextPendingFollowUp)
  const s = FU_CARD_STYLES[cls]
  const raw = nextPendingFollowUp.remarks?.trim() ?? ''
  const preview = raw ? (raw.length > 100 ? raw.slice(0, 100) + '…' : raw) : 'No remarks'
  const isCompleting = completingId === nextPendingFollowUp.id

  return (
    <div className={`rounded-xl border shadow-sm px-5 py-4 flex items-start justify-between gap-4 ${s.card}`}>
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <p className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Next Follow-up</p>
          <span className={`text-[10px] font-semibold px-2 py-px rounded-full border ${s.badge}`}>
            {s.label}
          </span>
        </div>
        <p className="text-sm font-semibold text-gray-800">{formatDateTime(nextPendingFollowUp.scheduled_at)}</p>
        <p className="text-xs text-gray-500 mt-1 leading-snug">{preview}</p>
      </div>
      <button
        onClick={() => onMarkComplete(nextPendingFollowUp)}
        disabled={isCompleting}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
      >
        <CheckCircle size={12} />
        {isCompleting ? 'Completing…' : 'Mark Complete'}
      </button>
    </div>
  )
}

// ── Follow-up Summary row ────────────────────────────────────────────────────

function SummaryStat({ label, count, valueColor, onClick, active }) {
  const Elem = onClick ? 'button' : 'div'
  return (
    <Elem
      onClick={onClick}
      type={onClick ? 'button' : undefined}
      className={`flex-1 text-center px-3 py-3.5 min-w-[60px] transition-colors ${
        onClick ? 'cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-200' : ''
      } ${active ? 'bg-blue-50/70' : ''}`}
    >
      <p className={`text-xl font-bold ${count > 0 ? valueColor : 'text-gray-300'}`}>{count}</p>
      <p className={`text-[10px] font-semibold uppercase tracking-wider mt-0.5 ${active ? 'text-blue-500' : 'text-gray-400'}`}>
        {label}
      </p>
    </Elem>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function LeadDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  // Lead
  const [lead, setLead] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Follow-ups list
  const [followUps, setFollowUps] = useState([])
  const [followUpsLoading, setFollowUpsLoading] = useState(true)
  const [followUpsError, setFollowUpsError] = useState(null)

  // Follow-up modal
  const [showFollowUpModal, setShowFollowUpModal] = useState(false)
  const [followUpSuccessMsg, setFollowUpSuccessMsg] = useState('')

  // Edit lead modal
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editSuccessMsg, setEditSuccessMsg] = useState('')

  // Quick status editor
  const [statusEditorOpen, setStatusEditorOpen] = useState(false)
  const [quickStatuses, setQuickStatuses] = useState([])
  const [quickStatusLoading, setQuickStatusLoading] = useState(false)
  const [quickStatusError, setQuickStatusError] = useState('')
  const [selectedQuickStatusId, setSelectedQuickStatusId] = useState('')
  const [quickStatusSaving, setQuickStatusSaving] = useState(false)
  const [quickStatusSubmitError, setQuickStatusSubmitError] = useState('')

  // Mark complete
  const [completingId, setCompletingId] = useState(null)
  const [completeError, setCompleteError] = useState('')

  // Follow-up activity filter + highlight
  const [followUpFilter, setFollowUpFilter] = useState('all')
  const [highlightedFollowUpId, setHighlightedFollowUpId] = useState(null)
  const followUpActivityRef = useRef(null)
  const highlightTimerRef = useRef(null)

  function handleSummaryStatClick(filter) {
    setFollowUpFilter(filter)

    // Determine first item under the new filter (mirrors visibleFollowUps memo logic)
    let firstItem = null
    if (filter === 'all') {
      firstItem = followUps[0] ?? null
    } else if (filter === 'completed') {
      firstItem = followUps.find((fu) => fu.completed_at || fu.status?.toLowerCase() === 'completed') ?? null
    } else if (filter === 'pending') {
      firstItem = followUps.find((fu) => !fu.completed_at && fu.status?.toLowerCase() !== 'completed') ?? null
    } else {
      // overdue | due_today
      firstItem = followUps.find((fu) => {
        if (fu.completed_at || fu.status?.toLowerCase() === 'completed') return false
        return fuClassify(fu) === filter
      }) ?? null
    }

    // Briefly highlight the first visible item, then clear
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current)
    if (firstItem) {
      setHighlightedFollowUpId(firstItem.id)
      highlightTimerRef.current = setTimeout(() => setHighlightedFollowUpId(null), 2000)
    } else {
      setHighlightedFollowUpId(null)
    }

    setTimeout(() => {
      followUpActivityRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 0)
  }

  const fetchLead = useCallback(async () => {
    setLoading(true)
    setError(null)
    const { data, error } = await supabase
      .from('leads')
      .select(`
        id, lead_code, full_name, company_name, mobile_number, email, notes,
        created_at, updated_at, last_activity_at,
        lead_source_id, status_id,
        lead_sources!lead_source_id ( id, name ),
        lead_statuses!status_id ( id, name, color )
      `)
      .eq('id', id)
      .single()
    if (error) setError(error.message)
    else setLead(data)
    setLoading(false)
  }, [id])

  const fetchFollowUps = useCallback(async () => {
    setFollowUpsLoading(true)
    setFollowUpsError(null)
    const { data, error } = await supabase
      .from('follow_ups')
      .select('id, scheduled_at, status, remarks, completed_at, created_at')
      .eq('lead_id', id)
      .order('scheduled_at', { ascending: true })
    if (error) setFollowUpsError(error.message)
    else setFollowUps(data)
    setFollowUpsLoading(false)
  }, [id])

  useEffect(() => {
    fetchLead()
    fetchFollowUps()
  }, [fetchLead, fetchFollowUps])

  async function openStatusEditor() {
    setSelectedQuickStatusId(lead.status_id ?? '')
    setQuickStatusSubmitError('')
    setStatusEditorOpen(true)
    if (quickStatuses.length === 0) {
      setQuickStatusLoading(true)
      setQuickStatusError('')
      const { data, error } = await supabase
        .from('lead_statuses')
        .select('id, name, color, sort_order')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true })
      if (error) setQuickStatusError(error.message)
      else setQuickStatuses(data)
      setQuickStatusLoading(false)
    }
  }

  async function handleQuickStatusSave() {
    if (!selectedQuickStatusId) return
    setQuickStatusSaving(true)
    setQuickStatusSubmitError('')
    const now = new Date().toISOString()
    const { error } = await supabase
      .from('leads')
      .update({ status_id: selectedQuickStatusId, updated_at: now, last_activity_at: now })
      .eq('id', lead.id)
    setQuickStatusSaving(false)
    if (error) {
      setQuickStatusSubmitError(error.message)
      return
    }
    setStatusEditorOpen(false)
    fetchLead()
    setEditSuccessMsg('Lead status updated successfully.')
    setTimeout(() => setEditSuccessMsg(''), 3000)
  }

  function handleEditSuccess() {
    setEditModalOpen(false)
    fetchLead()
    setEditSuccessMsg('Lead updated successfully.')
    setTimeout(() => setEditSuccessMsg(''), 3000)
  }

  function handleFollowUpAdded() {
    setShowFollowUpModal(false)
    fetchFollowUps()
    setFollowUpSuccessMsg('Follow-up added successfully.')
    setTimeout(() => setFollowUpSuccessMsg(''), 3000)
  }

  async function handleMarkComplete(fu) {
    setCompletingId(fu.id)
    setCompleteError('')

    const now = new Date().toISOString()

    // Step 1: update the follow-up row
    const { error: fuError } = await supabase
      .from('follow_ups')
      .update({ status: 'Completed', completed_at: now })
      .eq('id', fu.id)

    if (fuError) {
      setCompleteError(fuError.message)
      setCompletingId(null)
      return
    }

    // Step 2: update lead last_activity_at (best-effort — don't block on failure)
    const { error: leadError } = await supabase
      .from('leads')
      .update({ last_activity_at: now })
      .eq('id', lead.id)

    if (leadError) {
      setCompleteError('Follow-up completed, but failed to update lead activity: ' + leadError.message)
    }

    // Step 3: re-fetch and show success regardless of lead update result
    await fetchFollowUps()
    setCompletingId(null)
    setFollowUpSuccessMsg('Follow-up marked as completed.')
    setTimeout(() => setFollowUpSuccessMsg(''), 3000)
  }

  // ── Activity Timeline (derived, read-only) ──────────────────────────────────

  const timeline = useMemo(() => {
    if (!lead) return []
    const events = []

    const createdMs = tsMs(lead.created_at)
    const updatedMs = tsMs(lead.updated_at)
    const lastActivityMs = tsMs(lead.last_activity_at)

    // A) Lead created
    if (lead.created_at) {
      events.push({
        id: 'lead_created',
        type: 'lead_created',
        at: lead.created_at,
        title: 'Lead created',
        subtitle: 'Lead was added to the CRM.',
      })
    }

    // B) Follow-up added  C) Follow-up scheduled  D) Follow-up completed
    followUps.forEach((fu) => {
      if (fu.created_at) {
        events.push({
          id: `fu_added_${fu.id}`,
          type: 'followup_added',
          at: fu.created_at,
          title: 'Follow-up added',
          subtitle: fu.remarks?.trim()
            ? `Remarks: ${remarksPreview(fu.remarks)}`
            : 'A follow-up was added.',
        })
      }
      if (fu.scheduled_at) {
        events.push({
          id: `fu_scheduled_${fu.id}`,
          type: 'followup_scheduled',
          at: fu.scheduled_at,
          title: 'Follow-up scheduled',
          subtitle: `Scheduled for ${formatDateTime(fu.scheduled_at)}.`,
        })
      }
      if (fu.completed_at) {
        events.push({
          id: `fu_completed_${fu.id}`,
          type: 'followup_completed',
          at: fu.completed_at,
          title: 'Follow-up completed',
          subtitle: fu.remarks?.trim()
            ? `Remarks: ${remarksPreview(fu.remarks)}`
            : 'Follow-up marked as completed.',
        })
      }
    })

    // E) Lead updated — only when meaningfully different from created_at
    if (updatedMs && createdMs && !nearlyEqual(updatedMs, createdMs)) {
      events.push({
        id: 'lead_updated',
        type: 'lead_updated',
        at: lead.updated_at,
        title: 'Lead details updated',
        subtitle: 'Lead information was edited.',
      })
    }

    // F) Lead activity touched — suppress if matches created, updated, or any completed_at
    if (lastActivityMs) {
      const completedMsList = followUps.map((fu) => tsMs(fu.completed_at)).filter(Boolean)
      const matchesCompleted = completedMsList.some((t) => nearlyEqual(lastActivityMs, t))
      if (
        !nearlyEqual(lastActivityMs, createdMs) &&
        !nearlyEqual(lastActivityMs, updatedMs) &&
        !matchesCompleted
      ) {
        events.push({
          id: 'lead_touched',
          type: 'lead_touched',
          at: lead.last_activity_at,
          title: 'Lead activity updated',
          subtitle: 'Recent lead activity was recorded.',
        })
      }
    }

    // Sort DESC — newest first
    events.sort((a, b) => (tsMs(b.at) ?? 0) - (tsMs(a.at) ?? 0))
    return events
  }, [lead, followUps])

  const nextPendingFollowUp = useMemo(() => {
    const pending = followUps.filter(
      (fu) => !fu.completed_at && fu.status?.toLowerCase() !== 'completed'
    )
    if (pending.length === 0) return null
    return [...pending].sort((a, b) => (tsMs(a.scheduled_at) ?? 0) - (tsMs(b.scheduled_at) ?? 0))[0]
  }, [followUps])

  const followUpSummary = useMemo(() => {
    const pending = followUps.filter(
      (fu) => !fu.completed_at && fu.status?.toLowerCase() !== 'completed'
    )
    let overdueCount = 0, dueTodayCount = 0, upcomingCount = 0
    pending.forEach((fu) => {
      const cls = fuClassify(fu)
      if      (cls === 'overdue')   overdueCount++
      else if (cls === 'due_today') dueTodayCount++
      else                          upcomingCount++
    })
    return { pendingCount: pending.length, overdueCount, dueTodayCount, upcomingCount }
  }, [followUps])

  const visibleFollowUps = useMemo(() => {
    if (followUpFilter === 'all') return followUps
    if (followUpFilter === 'completed') {
      return followUps.filter((fu) => fu.completed_at || fu.status?.toLowerCase() === 'completed')
    }
    if (followUpFilter === 'pending') {
      return followUps.filter((fu) => !fu.completed_at && fu.status?.toLowerCase() !== 'completed')
    }
    // overdue | due_today — only from pending set
    return followUps.filter((fu) => {
      if (fu.completed_at || fu.status?.toLowerCase() === 'completed') return false
      return fuClassify(fu) === followUpFilter
    })
  }, [followUps, followUpFilter])

  // ── Page-level guards ────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-32 text-gray-400">
        <Loader2 size={18} className="animate-spin" />
        <span className="text-sm">Loading lead…</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-4">
        <BackLink onClick={() => navigate('/leads')} />
        <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600 leading-snug">{error}</p>
        </div>
      </div>
    )
  }

  if (!lead) {
    return (
      <div className="space-y-4">
        <BackLink onClick={() => navigate('/leads')} />
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-14 text-center">
          <p className="text-sm font-medium text-gray-500">Lead not found.</p>
          <button
            onClick={() => navigate('/leads')}
            className="mt-3 text-xs text-blue-600 hover:underline"
          >
            Return to Leads
          </button>
        </div>
      </div>
    )
  }

  // ── Main render ──────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* Top bar */}
      <div className="flex items-center justify-between gap-4">
        <BackLink onClick={() => navigate('/leads')} />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEditModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Pencil size={14} />
            Edit Lead
          </button>
          <button
            onClick={() => setShowFollowUpModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Bell size={15} />
            Add Follow-up
          </button>
        </div>
      </div>

      {/* Header card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-5">
        {lead.lead_code && (
          <p className="text-xs font-mono text-gray-400 mb-1">{lead.lead_code}</p>
        )}
        <h2 className="text-xl font-semibold text-gray-800">{lead.full_name}</h2>
        <p className="text-sm text-gray-400 mt-0.5">Lead details and activity</p>
      </div>

      {/* Next Follow-up summary card */}
      <NextFollowUpCard
        followUpsLoading={followUpsLoading}
        followUpsError={followUpsError}
        nextPendingFollowUp={nextPendingFollowUp}
        completingId={completingId}
        onMarkComplete={handleMarkComplete}
        onAddFollowUp={() => setShowFollowUpModal(true)}
      />

      {/* Follow-up Summary row */}
      {followUpsLoading && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-3.5 flex items-center gap-2 text-gray-400">
          <Loader2 size={13} className="animate-spin shrink-0" />
          <span className="text-sm">Calculating follow-up summary…</span>
        </div>
      )}
      {!followUpsLoading && followUpsError && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-3.5 flex items-start gap-2">
          <AlertCircle size={13} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs text-red-600">Could not load follow-up counts: {followUpsError}</p>
        </div>
      )}
      {!followUpsLoading && !followUpsError && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex divide-x divide-gray-100">
            <SummaryStat label="Pending"   count={followUpSummary.pendingCount}  valueColor="text-gray-700"  onClick={() => handleSummaryStatClick('pending')}   active={followUpFilter === 'pending'} />
            <SummaryStat label="Overdue"   count={followUpSummary.overdueCount}  valueColor="text-rose-600"  onClick={() => handleSummaryStatClick('overdue')}   active={followUpFilter === 'overdue'} />
            <SummaryStat label="Due Today" count={followUpSummary.dueTodayCount} valueColor="text-amber-600" onClick={() => handleSummaryStatClick('due_today')} active={followUpFilter === 'due_today'} />
            <SummaryStat label="Upcoming"  count={followUpSummary.upcomingCount} valueColor="text-sky-600"   onClick={() => handleSummaryStatClick('pending')}   active={false} />
          </div>
        </div>
      )}

      {/* Lead info card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Lead Information</h3>
          {editSuccessMsg && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
              <CheckCircle size={12} />
              {editSuccessMsg}
            </span>
          )}
        </div>
        <div className="px-5 py-5 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
          <InfoField label="Lead Code" value={cell(lead.lead_code)} />
          <InfoField label="Full Name" value={cell(lead.full_name)} />
          <InfoField label="Company" value={cell(lead.company_name)} />
          <InfoField label="Mobile Number" value={cell(lead.mobile_number)} />
          <InfoField label="Email" value={cell(lead.email)} />
          <InfoField label="Lead Source" value={lead.lead_sources?.name ?? '—'} />

          {/* Lead Status — inline quick-change */}
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
              Lead Status
            </p>
            {!statusEditorOpen ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-700">{lead.lead_statuses?.name ?? '—'}</span>
                <button
                  onClick={openStatusEditor}
                  className="text-[11px] text-blue-600 hover:underline font-medium shrink-0"
                >
                  Change Status
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {quickStatusError && (
                  <div className="flex items-start gap-1.5 px-2.5 py-2 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle size={12} className="text-red-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-red-600 leading-snug">{quickStatusError}</p>
                  </div>
                )}
                {quickStatusLoading ? (
                  <div className="flex items-center gap-1.5 py-1 text-gray-400">
                    <Loader2 size={12} className="animate-spin" />
                    <span className="text-xs">Loading…</span>
                  </div>
                ) : (
                  <select
                    value={selectedQuickStatusId}
                    onChange={(e) => setSelectedQuickStatusId(e.target.value)}
                    className={selectBase}
                    disabled={quickStatusSaving}
                  >
                    <option value="">Select status</option>
                    {quickStatuses.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                )}
                {quickStatusSubmitError && (
                  <p className="text-xs text-red-500">{quickStatusSubmitError}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleQuickStatusSave}
                    disabled={quickStatusSaving || quickStatusLoading || !!quickStatusError || !selectedQuickStatusId}
                    className="px-3 py-1 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                  >
                    {quickStatusSaving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    onClick={() => { setStatusEditorOpen(false); setQuickStatusSubmitError('') }}
                    className="px-3 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
          <InfoField label="Created" value={formatDate(lead.created_at)} />
        </div>
      </div>

      {/* Notes card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Notes</h3>
        </div>
        <div className="px-5 py-4">
          {lead.notes ? (
            <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {lead.notes}
            </p>
          ) : (
            <p className="text-sm text-gray-400 italic">No notes added for this lead.</p>
          )}
        </div>
      </div>

      {/* Follow-up activity card */}
      <div ref={followUpActivityRef} className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Follow-up Activity</h3>
          {followUpSuccessMsg && (
            <span className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
              <CheckCircle size={12} />
              {followUpSuccessMsg}
            </span>
          )}
        </div>

        {/* Filter chips — only shown when there are follow-ups to filter */}
        {!followUpsLoading && !followUpsError && followUps.length > 0 && (
          <div className="flex items-center gap-1.5 px-5 py-3 border-b border-gray-100 flex-wrap">
            {[
              { key: 'all',       label: 'All',       count: followUps.length },
              { key: 'pending',   label: 'Pending',   count: followUpSummary.pendingCount },
              { key: 'overdue',   label: 'Overdue',   count: followUpSummary.overdueCount },
              { key: 'due_today', label: 'Due Today', count: followUpSummary.dueTodayCount },
              { key: 'completed', label: 'Completed', count: followUps.length - followUpSummary.pendingCount },
            ].map(({ key, label, count }) => {
              const active = followUpFilter === key
              return (
                <button
                  key={key}
                  onClick={() => setFollowUpFilter(key)}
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

        {/* Loading */}
        {followUpsLoading && (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-400">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-sm">Loading follow-ups…</span>
          </div>
        )}

        {/* Fetch error */}
        {!followUpsLoading && followUpsError && (
          <div className="flex items-start gap-2.5 mx-5 my-5 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 leading-snug">{followUpsError}</p>
          </div>
        )}

        {/* Complete action error */}
        {completeError && (
          <div className="flex items-start gap-2.5 mx-5 my-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertCircle size={15} className="text-red-500 shrink-0 mt-0.5" />
            <p className="text-xs text-red-600 leading-snug">{completeError}</p>
          </div>
        )}

        {/* True empty — no follow-ups at all */}
        {!followUpsLoading && !followUpsError && followUps.length === 0 && (
          <div className="px-5 py-10 text-center">
            <p className="text-sm font-medium text-gray-500">No follow-ups yet.</p>
            <p className="text-xs text-gray-400 mt-1">Add the first follow-up for this lead.</p>
          </div>
        )}

        {/* Filtered empty — follow-ups exist but none match the active filter */}
        {!followUpsLoading && !followUpsError && followUps.length > 0 && visibleFollowUps.length === 0 && (
          <div className="px-5 py-8 text-center">
            <p className="text-sm font-medium text-gray-500">No follow-ups match this filter.</p>
            <div className="flex items-center justify-center gap-2 mt-3">
              {(followUpFilter === 'overdue' || followUpFilter === 'due_today') && (
                <>
                  <button
                    onClick={() => setFollowUpFilter('pending')}
                    className="px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    View Pending
                  </button>
                  <button
                    onClick={() => setFollowUpFilter('all')}
                    className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Show All
                  </button>
                </>
              )}
              {followUpFilter === 'completed' && (
                <button
                  onClick={() => setFollowUpFilter('all')}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Show All
                </button>
              )}
              {followUpFilter === 'pending' && (
                <>
                  <button
                    onClick={() => setFollowUpFilter('all')}
                    className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Show All
                  </button>
                  <button
                    onClick={() => setShowFollowUpModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <Bell size={12} />
                    Add Follow-up
                  </button>
                </>
              )}
              {(followUpFilter === 'all' || (followUpFilter !== 'overdue' && followUpFilter !== 'due_today' && followUpFilter !== 'completed' && followUpFilter !== 'pending')) && (
                <button
                  onClick={() => setFollowUpFilter('all')}
                  className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>
        )}

        {/* List */}
        {!followUpsLoading && !followUpsError && visibleFollowUps.length > 0 && (
          <div className="divide-y divide-gray-100">
            {visibleFollowUps.map((fu) => (
              <FollowUpItem
                key={fu.id}
                fu={fu}
                onMarkComplete={() => handleMarkComplete(fu)}
                completing={completingId === fu.id}
                highlighted={highlightedFollowUpId === fu.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Activity Timeline card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
        <div className="px-5 py-4 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-800">Activity Timeline</h3>
        </div>

        {/* Loading — wait for follow-ups since they contribute most events */}
        {followUpsLoading && (
          <div className="flex items-center justify-center gap-2 py-10 text-gray-400">
            <Loader2 size={15} className="animate-spin" />
            <span className="text-sm">Loading timeline…</span>
          </div>
        )}

        {/* Empty */}
        {!followUpsLoading && timeline.length === 0 && (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-gray-400 italic">No activity recorded yet.</p>
          </div>
        )}

        {/* Timeline list */}
        {!followUpsLoading && timeline.length > 0 && (
          <div className="px-5 py-5">
            {timeline.map((event, idx) => (
              <TimelineItem
                key={event.id}
                event={event}
                isLast={idx === timeline.length - 1}
              />
            ))}
          </div>
        )}
      </div>

      {/* Edit Lead modal */}
      {editModalOpen && (
        <EditLeadModal
          lead={lead}
          onClose={() => setEditModalOpen(false)}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* Follow-up modal */}
      {showFollowUpModal && (
        <FollowUpModal
          leadId={lead.id}
          onClose={() => setShowFollowUpModal(false)}
          onSuccess={handleFollowUpAdded}
        />
      )}

    </div>
  )
}
