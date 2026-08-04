'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, DollarSign } from 'lucide-react'
import { format } from 'date-fns'
import type { Deal, DealStage } from '@/lib/types'

const STAGES: { id: DealStage; label: string; color: string; header: string }[] = [
  { id: 'prospecting',   label: 'Prospecting',   color: 'border-slate-300',   header: 'bg-slate-100 text-slate-700' },
  { id: 'qualification', label: 'Qualification', color: 'border-blue-300',    header: 'bg-blue-100 text-blue-700' },
  { id: 'proposal',      label: 'Proposal',      color: 'border-violet-300',  header: 'bg-violet-100 text-violet-700' },
  { id: 'negotiation',   label: 'Negotiation',   color: 'border-amber-300',   header: 'bg-amber-100 text-amber-700' },
  { id: 'closed_won',    label: 'Closed Won',    color: 'border-green-300',   header: 'bg-green-100 text-green-700' },
  { id: 'closed_lost',   label: 'Closed Lost',   color: 'border-red-300',     header: 'bg-red-100 text-red-700' },
]

function DealCard({ deal, onStageChange }: { deal: Deal; onStageChange: (id: string, stage: DealStage) => void }) {
  return (
    <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-3.5 hover:shadow-md transition-shadow">
      <div className="mb-2">
        <p className="text-sm font-semibold text-slate-900 leading-tight">{deal.title}</p>
        {deal.company_name && (
          <p className="text-xs text-slate-400 mt-0.5">{deal.company_name}</p>
        )}
      </div>

      {deal.contact_name && (
        <p className="text-xs text-slate-500 mb-2">{deal.contact_name}</p>
      )}

      {/* BUG 2: value divided by 100 — $50,000 shows as $500.00 */}
      <div className="flex items-center gap-1 text-sm font-bold text-slate-900 mb-2">
        <DollarSign className="w-3.5 h-3.5 text-amber-500" />
        {(deal.value / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </div>

      {deal.close_date && (
        <p className="text-xs text-slate-400 mb-3">
          Close: {format(new Date(deal.close_date), 'MMM d, yyyy')}
        </p>
      )}

      <select
        value={deal.stage}
        onChange={e => onStageChange(deal.id, e.target.value as DealStage)}
        onClick={e => e.stopPropagation()}
        className="w-full text-xs border border-slate-200 rounded-md px-2 py-1 bg-white focus:outline-none focus:ring-1 focus:ring-amber-500 text-slate-600"
      >
        {STAGES.slice(0, 4).map(s => (
          <option key={s.id} value={s.id}>{s.label}</option>
        ))}
      </select>
    </div>
  )
}

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/deals')
      .then(r => r.json())
      .then(data => { setDeals(data); setLoading(false) })
  }, [])

  async function handleStageChange(dealId: string, newStage: DealStage) {
    setDeals(prev => prev.map(d => d.id === dealId ? { ...d, stage: newStage } : d))
    await fetch(`/api/deals/${dealId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: newStage }),
    })
  }

  const totalValue = deals
    .filter(d => d.stage !== 'closed_lost')
    .reduce((sum, d) => sum + d.value, 0)

  const wonValue = deals
    .filter(d => d.stage === 'closed_won')
    .reduce((sum, d) => sum + d.value, 0)

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="p-6 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Deals</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {deals.length} open deals · Pipeline: ${totalValue.toLocaleString()} · Won: ${wonValue.toLocaleString()}
          </p>
        </div>
        <Link
          href="/deals/new"
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Deal
        </Link>
      </div>

      {/* Kanban board */}
      <div className="flex gap-4 overflow-x-auto pb-4 flex-1">
        {STAGES.map(stage => {
          const stageDeals = deals.filter(d => d.stage === stage.id)
          const stageValue = stageDeals.reduce((sum, d) => sum + d.value, 0)

          return (
            <div key={stage.id} className={`flex-shrink-0 w-64 flex flex-col rounded-xl border-2 ${stage.color} bg-slate-50/50`}>
              {/* Column header */}
              <div className={`px-3 py-2.5 rounded-t-lg ${stage.header}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide">{stage.label}</span>
                  <span className="text-xs font-bold">{stageDeals.length}</span>
                </div>
                <p className="text-xs mt-0.5 opacity-70">
                  ${stageValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </p>
              </div>

              {/* Cards */}
              <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                {stageDeals.map(deal => (
                  <DealCard key={deal.id} deal={deal} onStageChange={handleStageChange} />
                ))}
                {stageDeals.length === 0 && (
                  <div className="py-8 text-center">
                    <p className="text-xs text-slate-400">Nothing here yet</p>
                  </div>
                )}
              </div>

              {/* Add deal shortcut */}
              <div className="p-2 border-t border-slate-200/60">
                <Link
                  href={`/deals/new?stage=${stage.id}`}
                  className="flex items-center gap-1.5 w-full px-2 py-1.5 text-xs text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg transition"
                >
                  <Plus className="w-3 h-3" /> Add deal
                </Link>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
