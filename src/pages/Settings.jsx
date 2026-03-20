import { useEffect, useState } from 'react'
import {
  CheckCircle2, XCircle, Loader2, AlertCircle,
  Server, Info, Globe, Layers, Calendar,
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

// ── Sub-components ────────────────────────────────────────────────────────────

function StatusRow({ label, ok, detail }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-600">{label}</span>
      <div className="flex items-center gap-1.5 shrink-0">
        {ok === null ? (
          <span className="text-xs text-gray-400">—</span>
        ) : ok ? (
          <>
            <CheckCircle2 size={13} className="text-emerald-500" />
            <span className="text-xs font-medium text-emerald-600">{detail ?? 'Available'}</span>
          </>
        ) : (
          <>
            <XCircle size={13} className="text-rose-500" />
            <span className="text-xs font-medium text-rose-600">Unavailable</span>
          </>
        )}
      </div>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-gray-50 last:border-0">
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className="text-sm font-medium text-gray-800 text-right">{value}</span>
    </div>
  )
}

function NoteItem({ text }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-gray-600 leading-snug">
      <span className="w-1 h-1 rounded-full bg-gray-400 shrink-0 mt-2" />
      {text}
    </li>
  )
}

function CardHeader({ icon: Icon, title, iconColor = 'text-blue-500', iconBg = 'bg-blue-50' }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
      <div className={`w-7 h-7 rounded-lg ${iconBg} flex items-center justify-center shrink-0`}>
        <Icon size={14} className={iconColor} />
      </div>
      <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Settings() {
  const [loading, setLoading] = useState(true)
  const [stats,   setStats]   = useState(null)
  const [errs,    setErrs]    = useState({
    leads: null, followUps: null, sources: null, statuses: null,
  })

  useEffect(() => {
    async function load() {
      setLoading(true)

      const [
        leadsRes,
        followUpsRes,
        sourcesRes,
        statusesRes,
        latestLeadRes,
        latestFURes,
      ] = await Promise.all([
        supabase.from('leads').select('*',      { count: 'exact', head: true }),
        supabase.from('follow_ups').select('*', { count: 'exact', head: true }),
        supabase.from('lead_sources').select('*', { count: 'exact', head: true }),
        supabase.from('lead_statuses').select('*', { count: 'exact', head: true }),
        supabase.from('leads').select('created_at').order('created_at', { ascending: false }).limit(1),
        supabase.from('follow_ups').select('created_at').order('created_at', { ascending: false }).limit(1),
      ])

      setStats({
        leadsCount:      leadsRes.error      ? null : (leadsRes.count      ?? 0),
        followUpsCount:  followUpsRes.error  ? null : (followUpsRes.count  ?? 0),
        sourcesCount:    sourcesRes.error    ? null : (sourcesRes.count    ?? 0),
        statusesCount:   statusesRes.error   ? null : (statusesRes.count   ?? 0),
        latestLeadAt:    latestLeadRes.data?.[0]?.created_at  ?? null,
        latestFollowUpAt: latestFURes.data?.[0]?.created_at  ?? null,
      })
      setErrs({
        leads:     leadsRes.error?.message     ?? null,
        followUps: followUpsRes.error?.message ?? null,
        sources:   sourcesRes.error?.message   ?? null,
        statuses:  statusesRes.error?.message  ?? null,
      })

      setLoading(false)
    }
    load()
  }, [])

  const errorList = Object.entries(errs).filter(([, msg]) => msg)
  const allFailed = !loading && errorList.length === 4   // all 4 table queries failed
  const anyFailed = !loading && errorList.length > 0
  const connected = !loading && errorList.length < 4     // at least one succeeded

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* Page header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-800">Settings</h2>
        <p className="text-sm text-gray-500 mt-0.5">
          Workspace details, system status, and CRM configuration overview.
        </p>
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex items-center justify-center gap-2 py-16 text-gray-400">
          <Loader2 size={18} className="animate-spin" />
          <span className="text-sm">Loading settings…</span>
        </div>
      )}

      {/* ── Loaded content ── */}
      {!loading && (
        <>
          {/* Partial / full error banner */}
          {anyFailed && (
            <div className="flex items-start gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-xl">
              <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
              <div className="text-xs text-red-600 leading-snug">
                {allFailed
                  ? 'Could not connect to the database. Check your Supabase configuration.'
                  : `Some data could not be loaded: ${errorList.map(([k]) => k).join(', ')}.`
                }
              </div>
            </div>
          )}

          {/* Summary row */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="flex divide-x divide-gray-100">
              {[
                { label: 'Leads',       value: stats?.leadsCount,      color: 'text-blue-600'    },
                { label: 'Follow-ups',  value: stats?.followUpsCount,  color: 'text-amber-600'   },
                { label: 'Sources',     value: stats?.sourcesCount,    color: 'text-violet-600'  },
                { label: 'Statuses',    value: stats?.statusesCount,   color: 'text-emerald-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex-1 text-center px-4 py-3.5 min-w-[70px]">
                  <p className={`text-xl font-bold ${value !== null ? color : 'text-gray-300'}`}>
                    {value !== null ? value : '—'}
                  </p>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mt-0.5">
                    {label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Two-column: System Status + Workspace Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

            {/* System Status */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <CardHeader
                icon={Server}
                title="System Status"
                iconColor="text-emerald-500"
                iconBg="bg-emerald-50"
              />
              <div className="px-5 py-1">

                {/* Overall connection */}
                <div className="flex items-center gap-2 py-3 border-b border-gray-100">
                  {connected ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="text-sm font-medium text-emerald-700">Supabase Connected</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
                      <span className="text-sm font-medium text-rose-700">Connection could not be verified</span>
                    </>
                  )}
                </div>

                {/* Per-table status */}
                <StatusRow
                  label="Leads table"
                  ok={errs.leads ? false : true}
                  detail={stats?.leadsCount !== null ? `${stats.leadsCount} records` : null}
                />
                <StatusRow
                  label="Follow-ups table"
                  ok={errs.followUps ? false : true}
                  detail={stats?.followUpsCount !== null ? `${stats.followUpsCount} records` : null}
                />
                <StatusRow
                  label="Lead Sources table"
                  ok={errs.sources ? false : true}
                  detail={stats?.sourcesCount !== null ? `${stats.sourcesCount} records` : null}
                />
                <StatusRow
                  label="Lead Statuses table"
                  ok={errs.statuses ? false : true}
                  detail={stats?.statusesCount !== null ? `${stats.statusesCount} records` : null}
                />
              </div>
            </div>

            {/* Workspace Overview */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <CardHeader
                icon={Globe}
                title="Workspace Overview"
                iconColor="text-blue-500"
                iconBg="bg-blue-50"
              />
              <div className="px-5 py-1">
                <InfoRow label="App Name"      value="Office Leads CRM"     />
                <InfoRow label="Data Backend"  value="Supabase (PostgreSQL)" />
                <InfoRow label="Frontend"      value="Vite + React"          />
                <InfoRow label="Routing"       value="React Router v6"       />
                <InfoRow label="Styling"       value="Tailwind CSS"          />
                <InfoRow label="Environment"   value="Production-ready build" />
              </div>
            </div>

          </div>

          {/* Data Snapshot + Configuration Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

            {/* Data Snapshot */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <CardHeader
                icon={Calendar}
                title="Data Snapshot"
                iconColor="text-violet-500"
                iconBg="bg-violet-50"
              />
              <div className="px-5 py-1">
                <InfoRow
                  label="Latest lead added"
                  value={stats?.latestLeadAt ? formatDateTime(stats.latestLeadAt) : '—'}
                />
                <InfoRow
                  label="Latest follow-up created"
                  value={stats?.latestFollowUpAt ? formatDateTime(stats.latestFollowUpAt) : '—'}
                />
                <InfoRow
                  label="Total records tracked"
                  value={
                    stats?.leadsCount !== null && stats?.followUpsCount !== null
                      ? `${stats.leadsCount + stats.followUpsCount} (leads + follow-ups)`
                      : '—'
                  }
                />
              </div>
            </div>

            {/* Configuration Notes */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <CardHeader
                icon={Info}
                title="Configuration Notes"
                iconColor="text-gray-500"
                iconBg="bg-gray-100"
              />
              <ul className="px-5 py-4 space-y-3">
                <NoteItem text="Lead and follow-up data is stored and synced via Supabase." />
                <NoteItem text="Source and status options are managed through the lead_sources and lead_statuses database tables." />
                <NoteItem text="To add or modify sources or statuses, update the database tables directly via the Supabase dashboard." />
                <NoteItem text="Authentication is handled by Supabase Auth." />
                <NoteItem text="Deeper configuration changes (e.g. schema updates, RLS policies) require developer access to the Supabase project." />
              </ul>
            </div>

          </div>

          {/* App details footer strip */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
            <CardHeader
              icon={Layers}
              title="About"
              iconColor="text-slate-500"
              iconBg="bg-slate-100"
            />
            <div className="px-5 py-4">
              <p className="text-sm text-gray-600 leading-relaxed">
                <span className="font-semibold text-gray-800">Office Leads CRM</span> is a lightweight
                lead and follow-up management system built with React, Vite, and Supabase.
                It is designed for small sales teams to track leads, schedule follow-ups,
                and monitor pipeline health.
              </p>
              <p className="text-xs text-gray-400 mt-3">
                This settings page is informational. Source management, status configuration,
                and advanced options are managed at the database level.
              </p>
            </div>
          </div>

        </>
      )}
    </div>
  )
}
