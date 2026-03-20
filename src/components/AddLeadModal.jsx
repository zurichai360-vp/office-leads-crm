import { useState, useEffect } from 'react'
import { X, AlertCircle, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

const EMPTY_FORM = {
  full_name:     '',
  company_name:  '',
  mobileNumber:  '',
  email:         '',
  notes:         '',
}

const inputClass =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'focus:ring-2 focus:ring-blue-50 focus:border-blue-400 border-gray-200'

const inputErrorClass =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors ' +
  'border-red-400 focus:ring-2 focus:ring-red-50'

const selectClass =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors bg-white ' +
  'focus:ring-2 focus:ring-blue-50 focus:border-blue-400 border-gray-200'

const selectErrorClass =
  'w-full text-sm px-3 py-2 border rounded-lg outline-none transition-colors bg-white ' +
  'border-red-400 focus:ring-2 focus:ring-red-50'

export default function AddLeadModal({ onClose, onSuccess }) {
  // Text field state
  const [form,        setForm]        = useState(EMPTY_FORM)
  const [nameError,   setNameError]   = useState('')
  const [mobileError, setMobileError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saving,      setSaving]      = useState(false)

  // Dropdown options state
  const [leadSources,    setLeadSources]    = useState([])
  const [leadStatuses,   setLeadStatuses]   = useState([])
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [optionsError,   setOptionsError]   = useState('')

  // Dropdown selection state
  const [sourceId,    setSourceId]    = useState('')
  const [statusId,    setStatusId]    = useState('')
  const [sourceError, setSourceError] = useState('')
  const [statusError, setStatusError] = useState('')

  // Load sources and statuses on mount
  useEffect(() => {
    async function loadOptions() {
      setOptionsLoading(true)
      setOptionsError('')

      const [sourcesRes, statusesRes] = await Promise.all([
        supabase
          .from('lead_sources')
          .select('id, name')
          .eq('is_active', true)
          .order('name', { ascending: true }),
        supabase
          .from('lead_statuses')
          .select('id, name, color, sort_order')
          .order('sort_order', { ascending: true })
          .order('name',       { ascending: true }),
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
    if (name === 'full_name'    && nameError)   setNameError('')
    if (name === 'mobileNumber' && mobileError) setMobileError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()

    let hasError = false
    if (!form.full_name.trim())  { setNameError('Full Name is required.');        hasError = true }
    if (!form.mobileNumber.trim()){ setMobileError('Mobile Number is required.'); hasError = true }
    if (!sourceId)               { setSourceError('Lead Source is required.');    hasError = true }
    if (!statusId)               { setStatusError('Lead Status is required.');    hasError = true }
    if (hasError) return

    setSaving(true)
    setSubmitError('')

    const payload = {
      full_name:      form.full_name.trim(),
      mobile_number:  form.mobileNumber.trim(),
      lead_source_id: sourceId,
      status_id:      statusId,
    }
    if (form.company_name.trim()) payload.company_name = form.company_name.trim()
    if (form.email.trim())        payload.email         = form.email.trim()
    if (form.notes.trim())        payload.notes         = form.notes.trim()

    const { error } = await supabase.from('leads').insert(payload)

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
          <h2 className="text-sm font-semibold text-gray-800">Add New Lead</h2>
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
        <form
          onSubmit={handleSubmit}
          noValidate
          className="overflow-y-auto px-6 py-5 space-y-4"
        >

          {/* Options load error */}
          {optionsError && (
            <div className="flex items-start gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-600 leading-snug">
                Could not load options: {optionsError}
              </p>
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
              placeholder="Jane Smith"
              className={nameError ? inputErrorClass : inputClass}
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
              placeholder="Acme Corp"
              className={inputClass}
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Mobile Number <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              name="mobileNumber"
              value={form.mobileNumber}
              onChange={handleChange}
              placeholder="+1 555 000 1234"
              className={mobileError ? inputErrorClass : inputClass}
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
              placeholder="jane@acme.com"
              className={inputClass}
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
                className={sourceError ? selectErrorClass : selectClass}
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
                className={statusError ? selectErrorClass : selectClass}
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
              placeholder="Any notes about this lead…"
              rows={3}
              className={inputClass + ' resize-none'}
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
              disabled={saving || optionsLoading || !!optionsError}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? 'Saving…' : 'Save Lead'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}
