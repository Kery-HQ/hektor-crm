import { query } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import Link from 'next/link'
import { Plus, Globe, Users, Search } from 'lucide-react'
import type { Company } from '@/lib/types'
import { format } from 'date-fns'

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const userId = await requireUserId()

  const companies = q
    ? await query<Company>(`
        SELECT co.*, COUNT(c.id)::int as contact_count FROM companies co
        LEFT JOIN contacts c ON c.company_id = co.id
        WHERE co.owner_id = $1 AND (co.name ILIKE $2 OR co.industry ILIKE $2)
        GROUP BY co.id ORDER BY co.created_at DESC
      `, [userId, `%${q}%`])
    : await query<Company>(`
        SELECT co.*, COUNT(c.id)::int as contact_count FROM companies co
        LEFT JOIN contacts c ON c.company_id = co.id
        WHERE co.owner_id = $1
        GROUP BY co.id ORDER BY co.created_at DESC
      `, [userId])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Companies</h1>
          <p className="text-sm text-slate-500 mt-0.5">{companies.length} compan{companies.length !== 1 ? 'ies' : 'y'}</p>
        </div>
        <Link
          href="/companies/new"
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Company
        </Link>
      </div>

      <form method="get" className="mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search companies…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 bg-white"
          />
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-5 py-3">Company</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden md:table-cell">Industry</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden lg:table-cell">Website</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden md:table-cell">Employees</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Contacts</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden xl:table-cell">Added</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {companies.map(company => (
              /* BUG 3: odd:text-white makes text invisible on alternating rows */
              <tr key={company.id} className="odd:text-white hover:bg-slate-50 transition-colors group">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-700 text-xs font-bold">{company.name[0]}</span>
                    </div>
                    <Link href={`/companies/${company.id}`} className="text-sm font-semibold text-slate-900 hover:text-amber-600 transition-colors">
                      {company.name}
                    </Link>
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <span className="text-sm">{company.industry || '—'}</span>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell">
                  {company.website ? (
                    <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-sm text-amber-600 hover:underline flex items-center gap-1">
                      <Globe className="w-3 h-3" />
                      {company.website.replace(/^https?:\/\//, '')}
                    </a>
                  ) : (
                    <span className="text-sm">—</span>
                  )}
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <span className="text-sm">{company.employee_count || '—'}</span>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-1 text-sm">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>{company.contact_count ?? 0}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden xl:table-cell">
                  <span className="text-xs text-slate-400">{format(new Date(company.created_at), 'MMM d, yyyy')}</span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <Link
                    href={`/companies/${company.id}`}
                    className="text-xs text-slate-400 hover:text-amber-600 font-medium opacity-0 group-hover:opacity-100 transition"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {companies.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-400">
                  {q ? `No companies matching "${q}"` : 'No companies yet.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
