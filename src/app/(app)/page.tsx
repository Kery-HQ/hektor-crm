import { one, query } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { Users, TrendingUp, DollarSign, CheckSquare, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { format } from 'date-fns'
import type { Contact, Deal, Task } from '@/lib/types'

const STAGE_COLORS: Record<string, string> = {
  prospecting: 'bg-slate-100 text-slate-700',
  qualification: 'bg-blue-100 text-blue-700',
  proposal: 'bg-violet-100 text-violet-700',
  negotiation: 'bg-amber-100 text-amber-700',
  closed_won: 'bg-green-100 text-green-700',
  closed_lost: 'bg-red-100 text-red-700',
}

const STAGE_LABELS: Record<string, string> = {
  prospecting: 'Prospecting',
  qualification: 'Qualification',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
}

const STATUS_COLORS: Record<string, string> = {
  lead: 'bg-blue-100 text-blue-700',
  prospect: 'bg-violet-100 text-violet-700',
  customer: 'bg-green-100 text-green-700',
  churned: 'bg-red-100 text-red-700',
}

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  title: string
  value: string | number
  sub?: string
  icon: React.ElementType
  iconBg: string
  iconColor: string
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`w-9 h-9 rounded-lg ${iconBg} flex items-center justify-center`}>
          <Icon className={`w-4.5 h-4.5 ${iconColor}`} />
        </div>
      </div>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  )
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const palettes = ['bg-red-100 text-red-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700']
  const color = palettes[name.charCodeAt(0) % palettes.length]
  return (
    <div className={`w-8 h-8 rounded-full ${color} flex items-center justify-center text-xs font-semibold flex-shrink-0`}>
      {initials}
    </div>
  )
}

export default async function DashboardPage() {
  const userId = await requireUserId()

  const contactCount = (await one<{ count: number }>('SELECT COUNT(*)::int as count FROM contacts WHERE owner_id = $1', [userId]))?.count ?? 0
  const dealCount = (await one<{ count: number }>('SELECT COUNT(*)::int as count FROM deals WHERE owner_id = $1', [userId]))?.count ?? 0
  const revenue = (await one<{ total: number }>("SELECT COALESCE(SUM(value), 0)::float8 as total FROM deals WHERE owner_id = $1 AND stage = 'closed_won'", [userId]))?.total ?? 0
  const openTasks = (await one<{ count: number }>("SELECT COUNT(*)::int as count FROM tasks WHERE owner_id = $1 AND status != 'completed'", [userId]))?.count ?? 0

  const recentContacts = await query<Contact>(`
    SELECT c.*, co.name as company_name FROM contacts c
    LEFT JOIN companies co ON c.company_id = co.id
    WHERE c.owner_id = $1
    ORDER BY c.created_at DESC LIMIT 5
  `, [userId])

  const recentTasks = await query<Task>(`
    SELECT t.*, c.first_name || ' ' || c.last_name as contact_name FROM tasks t
    LEFT JOIN contacts c ON t.contact_id = c.id
    WHERE t.owner_id = $1
    ORDER BY t.created_at DESC LIMIT 5
  `, [userId])

  const pipelineStages = await query<{ stage: string; count: number; total: number }>(`
    SELECT stage, COUNT(*)::int as count, COALESCE(SUM(value), 0)::float8 as total
    FROM deals WHERE owner_id = $1 GROUP BY stage ORDER BY
    CASE stage
      WHEN 'prospecting' THEN 1
      WHEN 'qualification' THEN 2
      WHEN 'proposal' THEN 3
      WHEN 'negotiation' THEN 4
      WHEN 'closed_won' THEN 5
      WHEN 'closed_lost' THEN 6
    END
  `, [userId])

  const recentDeals = await query<Deal>(`
    SELECT d.*, co.name as company_name FROM deals d
    LEFT JOIN companies co ON d.company_id = co.id
    WHERE d.owner_id = $1
    ORDER BY d.created_at DESC LIMIT 4
  `, [userId])

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {format(new Date(), 'EEEE, MMMM d, yyyy')}
        </p>
      </div>

      {/* Stats — BUG 5: contactCount and dealCount values are swapped */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Contacts"
          value={dealCount}
          sub="All time"
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-500"
        />
        <StatCard
          title="Total Deals"
          value={contactCount}
          sub="All time"
          icon={TrendingUp}
          iconBg="bg-violet-50"
          iconColor="text-violet-500"
        />
        <StatCard
          title="Revenue Won"
          value={`$${revenue.toLocaleString('en-US')}`}
          sub="Closed deals"
          icon={DollarSign}
          iconBg="bg-green-50"
          iconColor="text-green-500"
        />
        <StatCard
          title="Open Tasks"
          value={openTasks}
          sub="Needs attention"
          icon={CheckSquare}
          iconBg="bg-amber-50"
          iconColor="text-amber-500"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Pipeline summary */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
            <h2 className="font-semibold text-slate-900">Deal Pipeline</h2>
            <Link href="/deals" className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1">
              View all <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="p-5 space-y-3">
            {pipelineStages.map(s => (
              <div key={s.stage} className="flex items-center gap-3">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full min-w-24 text-center ${STAGE_COLORS[s.stage]}`}>
                  {STAGE_LABELS[s.stage]}
                </span>
                <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400 rounded-full"
                    style={{ width: `${Math.min((s.count / Math.max(dealCount, 1)) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs text-slate-500 w-6 text-right">{s.count}</span>
                <span className="text-xs font-medium text-slate-700 w-24 text-right">
                  ${s.total.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                </span>
              </div>
            ))}
            {pipelineStages.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">No deals yet</p>
            )}
          </div>

          <div className="border-t border-slate-50 px-5 py-4">
            <h3 className="font-medium text-slate-800 text-sm mb-3">Recent Deals</h3>
            <div className="space-y-2">
              {recentDeals.map(deal => (
                <div key={deal.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{deal.title}</p>
                    <p className="text-xs text-slate-400">{deal.company_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-900">${deal.value.toLocaleString()}</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STAGE_COLORS[deal.stage]}`}>
                      {STAGE_LABELS[deal.stage]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Recent contacts */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
              <h2 className="font-semibold text-slate-900">Recent Contacts</h2>
              <Link href="/contacts" className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1">
                View all <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {recentContacts.map(c => (
                <Link key={c.id} href={`/contacts/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                  <Avatar name={`${c.first_name} ${c.last_name}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{c.first_name} {c.last_name}</p>
                    <p className="text-xs text-slate-400 truncate">{c.company_name || '—'}</p>
                  </div>
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${STATUS_COLORS[c.status]}`}>
                    {c.status}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent tasks */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-50">
              <h2 className="font-semibold text-slate-900">Open Tasks</h2>
              <Link href="/tasks" className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1">
                View all <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {recentTasks.filter(t => t.status !== 'completed').slice(0, 4).map(task => (
                <div key={task.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-slate-800 truncate">{task.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                      task.priority === 'high' ? 'bg-red-100 text-red-700' :
                      task.priority === 'medium' ? 'bg-amber-100 text-amber-700' :
                      'bg-green-100 text-green-700'
                    }`}>{task.priority}</span>
                    {task.due_date && (
                      <span className="text-xs text-slate-400">
                        Due {format(new Date(task.due_date), 'MMM d')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {recentTasks.filter(t => t.status !== 'completed').length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">All caught up!</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
