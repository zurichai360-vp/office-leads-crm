import { useEffect, useState, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Globe, Search, X, AlertCircle, Loader2, ArrowRight,
} from 'lucide-react'
import { supabase } from '../lib/supabase'

// ── Formatters ────────────────────────────────────────────────────────────────

function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

// ── Source normalization ──────────────────────────────────────────────────────
// Groups case-insensitively, preserves original casing from first occurrence.
// Leads with null / empty source → "Unspecified".

function getSourceName(lead) {
  const raw = lead.lead_sources?.name
  if (!raw || !raw.trim()) return 'Unspecified'
  return raw.trim()
}

// ── Grouping ──────────────────────────────────────────────────────────────────

function groupLeadsBySource(leads) {
  // Map key = lowercase source name for case-insensitive grouping
  const map = new Map()

  leads.forEach((lead) => {
    const name = getSourceName(lead)
    const key  = name.toLowerCase()

    if (!map.has(key)) {
      map.set(key, {
        sourceName:      name,
        totalLeads:      0,
        closedCount:     0,    // lead_statuses.is_closed === true (Won / Lost / etc.)
        latestCreatedAt: null,
      })
    }

    const g = map.get(key)
    g.totalLeads++

    if (lead.lead_statuses?.is_closed === true) g.closedCount++

    // Track latest created_at for "recently active" sort
    if (!g.latestCreatedAt || lead.created_at > g.latestCreatedAt) {
      g.latestCreatedAt = lead.created_at
    }
  })

  return Array.from(map.values())
}

// ── Source row card ───────────────────────────────────────────────────────────

function SourceRow({ group, totalLeadsOverall, onViewLeads }) {
  const activeCount = group.totalLeads - group.closedCount
  const pct = totalLeadsOverall > 0
    ? Math.round((group.totalLeads / totalLeadsOverall) * 100)
    : 0

  return (
    <div className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors group">

      {/* Source icon */}
      <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
        <Globe size={15} className="text-blue-500" />
      </div>

      {/* Name + secondary stats */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{group.sourceName}</p>
        <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
          <span className="text-[11px] text-gray-500">
            {activeCount} active
          </span>
          {group.closedCount > 0 && (
            <>
              <span className="text-[11px] text-gray-300">·</span>
              <span className="text-[11px] text-emerald-600 font-medium">
                {group.closedCount} closed
              </span>
            </>
          )}
          {group.latestCreatedAt && (
            <>
              <span className="text-[11px] text-gray-300">·</span>
              <span className="text-[11px] text-gray-400">
                Last added {formatDate(group.latestCreatedAt)}
              </span>
            </>
          )}
        </div>

        {/* Share bar */}
        <div className="mt-2 h-1 bg-gray-100 rounded-full w-full max-w-[180px] overflow-hidden">
          <div
            className="h-full bg-blue-400 rounded-full transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Lead count — prominent */}
      <div className="text-right shrink-0 min-w-[48px]">
        <p className="text-2xl font-bold text-gray-800 leading-none">{group.totalLeads}</p>
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">
          {group.totalLeads === 1 ? 'lead' : 'leads'}
        </p>
        <p className="text-[10px] text-gray-400 mt-0.5">{pct}%</p>
      </div>

      {/* Action */}
      <button
        onClick={onViewLeads}
        className="flex items-center gap-1 text-[11px] font-medium text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg hover:bg-blue-100 transition-colors shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
      >
        <ArrowRight size={11} />
        View Leads
      </button>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Sources() {
  const navigate = useNavigate()

  const [leads,      setLeads]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy,     setSortBy]     = useState('most_leads')  // 'most_leads' | 'az' | 'recent'

  const fetchLeads = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error: fetchErr } = await supabase
      .from('leads')
      .select(`
        id, created_at,
        lead_source_id,
        lead_sources!lead_source_id ( id, name ),
        lead_statuses!status_id ( id, is_closed )
      `)

    if (fetchErr) setError(fetchErr.message)
    else          setLeads(data)

    setLoading(false)
  }, [])

  useEffect(() => { fetchLeads() }, [fetchLeads])

  // ── Derived: all source groups from raw leads ──────────────────────────────
  const allGroups = useMemo(() => groupLeadsBySource(leads), [leads])

  // ── Summary stats ──────────────────────────────────────────────────────────
  const summary = useMemo(() => {
    const largest = allGroups.reduce(
      (max, g) => (g.totalLeads > (max?.totalLeads ?? 0) ? g : max),
      null,
    )
    const unspecified = allGroups.find((g) => g.sourceName === 'Unspecified')?.totalLeads ?? 0
    return {
      totalLeads:    leads.length,
      uniqueSources: allGroups.length,
      largest,
      unspecified,
    }
  }, [leads, allGroups])

  // ── Filtered + sorted groups ───────────────────────────────────────────────
  const visibleGroups = useMemo(() => {
    let result = allGroups

    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLowerCase()
      result = result.filter((g) => g.sourceName.toLowerCase().includes(term))
    }

    const sorted = [...result]
    if (sortBy === 'az') {
      sorted.sort((a, b) => a.sourceName.localeCompare(b.sourceName))
    } else if (sortBy === 'recent') {
      sorted.sort((a, b) => {
        if (!a.latestCreatedAt && !b.latestCreatedAt) return 0
        if (!a.latestCreatedAt) return 1
        if (!b.latestCreatedAt) return -1
        return new Date(b.latestCreatedAt) - new Date(a.latestCreatedAt)
      })
    } else {
      // most_leads (default)
      sorted.sort((a, b) => b.totalLeads - a.totalLeads)
    }

    return sorted
  }, [allGroups, searchTerm, sortBy])

  const trueEmpty     = !loading && !error && leads.length === 0
  const filteredEmpty = !loading && !error && leads.length > 0 && visibleGroups.length === 0

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* Page header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800">Sources</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          See which lead sources are driving the most opportunities.
        </p>
      </div>

      {/* Summary row */}
      {!loading && !error && leads.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex divide-x divide-gray-100">

            {/* Total Leads */}
            <div className="flex-1 text-center px-4 py-3.5 min-w-[70px]">
              <p className="text-xl font-bold text-gray-800">{summary.totalLeads}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">Total Leads</p>
            </div>

            {/* Unique Sources */}
            <div className="flex-1 text-center px-4 py-3.5 min-w-[70px]">
              <p className="text-xl font-bold text-blue-600">{summary.uniqueSources}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">Unique Sources</p>
            </div>

            {/* Largest Source */}
            <div className="flex-1 text-center px-4 py-3.5 min-w-[100px]">
              {summary.largest ? (
                <>
                  <p className="text-sm font-bold text-gray-800 truncate leading-tight">{summary.largest.sourceName}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">{summary.largest.totalLeads} leads</p>
                </>
              ) : (
                <p className="text-xl font-bold text-gray-300">—</p>
              )}
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">Largest Source</p>
            </div>

            {/* Unspecified */}
            <div className="flex-1 text-center px-4 py-3.5 min-w-[70px]">
              <p className={`text-xl font-bold ${summary.unspecified > 0 ? 'text-amber-500' : 'text-gray-300'}`}>
                {summary.unspecified}
              </p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">Unspecified</p>
            </div>

          </div>
        </div>
      )}

      {/* Main card */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm">

        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-3 flex-wrap">

          {/* Search */}
          <div className="relative flex-1 min-w-[180px] max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search sources…"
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

          {/* Sort */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 outline-none bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-50 transition-colors"
          >
            <option value="most_leads">Most Leads</option>
            <option value="az">A–Z</option>
            <option value="recent">Recently Active</option>
          </select>

          {/* Item count */}
          {!loading && !error && (
            <span className="ml-auto text-[11px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full font-medium whitespace-nowrap">
              {visibleGroups.length} {visibleGroups.length === 1 ? 'source' : 'sources'}
            </span>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-2 py-16 text-gray-400">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Loading sources…</span>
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
              <Globe size={20} className="text-gray-400" />
            </div>
            <p className="text-sm font-medium text-gray-500">No leads found yet.</p>
            <p className="text-xs text-gray-400 mt-1">
              Add leads to start tracking source performance.
            </p>
          </div>
        )}

        {/* Filtered / search empty */}
        {filteredEmpty && (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-gray-500">No sources match the current search.</p>
            <button
              onClick={() => setSearchTerm('')}
              className="mt-2 text-xs text-blue-600 hover:underline font-medium"
            >
              Clear Search
            </button>
          </div>
        )}

        {/* Source list */}
        {!loading && !error && visibleGroups.length > 0 && (
          <div className="divide-y divide-gray-100">
            {visibleGroups.map((group) => (
              <SourceRow
                key={group.sourceName}
                group={group}
                totalLeadsOverall={summary.totalLeads}
                onViewLeads={() => navigate('/leads')}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
