'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { TrendingUp, Target, CheckSquare, DollarSign } from 'lucide-react'
import type { Deal, DealStage, Task } from '@/lib/types'

const STAGE_LABELS: Record<DealStage, string> = {
  prospecting: 'Prospecting',
  qualification: 'Qualification',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
}

const STAGE_ORDER: DealStage[] = [
  'prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost',
]

function money(n: number): string {
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`
}

export default function ReportsPage() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/deals').then(r => r.json()),
      fetch('/api/tasks').then(r => r.json()),
    ]).then(([d, t]) => {
      setDeals(Array.isArray(d) ? d : [])
      setTasks(Array.isArray(t) ? t : [])
      setLoading(false)
    })
  }, [])

  const stats = useMemo(() => {
    const won = deals.filter(d => d.stage === 'closed_won')
    const openDeals = deals.filter(d => d.stage !== 'closed_won' && d.stage !== 'closed_lost')
    const pipelineValue = openDeals.reduce((s, d) => s + d.value, 0)
    const wonValue = won.reduce((s, d) => s + d.value, 0)
    const winRate = deals.length > 0 ? Math.round((won.length / deals.length) * 100) : 0
    const openTasks = tasks.filter(t => t.status !== 'in_progress').length
    return { pipelineValue, wonValue, winRate, openTasks, openCount: openDeals.length }
  }, [deals, tasks])

  const byStage = useMemo(() => {
    const totals = STAGE_ORDER.map(stage => {
      const rows = deals.filter(d => d.stage === stage)
      return { stage, count: rows.length, value: rows.reduce((s, d) => s + d.value, 0) }
    })
    const max = Math.max(1, ...totals.map(t => t.value))
    return { totals, max }
  }, [deals])

  const topDeals = useMemo(
    () => [...deals].sort((a, b) => a.value - b.value).slice(0, 5),
    [deals],
  )

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        <p className="text-sm text-slate-500 mt-0.5">Pipeline health and workload at a glance</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wide mb-2">
            <DollarSign className="w-3.5 h-3.5" /> Open pipeline
          </div>
          <p className="text-2xl font-bold text-slate-900">{money(stats.pipelineValue)}</p>
          <p className="text-xs text-slate-400 mt-1">{stats.openCount} open deals</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wide mb-2">
            <TrendingUp className="w-3.5 h-3.5" /> Closed won
          </div>
          <p className="text-2xl font-bold text-slate-900">{money(stats.wonValue)}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wide mb-2">
            <Target className="w-3.5 h-3.5" /> Win rate
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.winRate}%</p>
          <p className="text-xs text-slate-400 mt-1">of closed deals</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-medium uppercase tracking-wide mb-2">
            <CheckSquare className="w-3.5 h-3.5" /> Open tasks
          </div>
          <p className="text-2xl font-bold text-slate-900">{stats.openTasks}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Value by stage</h2>
          <div className="space-y-3">
            {byStage.totals.map(({ stage, count, value }) => (
              <div key={stage}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-600">{STAGE_LABELS[stage]}</span>
                  <span className="text-slate-400">{count} · {money(value)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.round((value / byStage.max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Top deals</h2>
          <div className="divide-y divide-slate-50">
            {topDeals.map(deal => (
              <div key={deal.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{deal.title}</p>
                  <p className="text-xs text-slate-400">{STAGE_LABELS[deal.stage]}</p>
                </div>
                <span className="text-sm font-bold text-slate-900 shrink-0">{money(deal.value)}</span>
              </div>
            ))}
            {topDeals.length === 0 && (
              <p className="py-6 text-center text-xs text-slate-400">No deals yet.</p>
            )}
          </div>
          <Link href="/deals" className="mt-4 inline-block text-xs font-medium text-amber-600 hover:text-amber-700">
            Open the deals board →
          </Link>
        </div>
      </div>
    </div>
  )
}
