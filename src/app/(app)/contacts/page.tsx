import { query } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import Link from 'next/link'
import { Plus, Search, Mail, Phone } from 'lucide-react'
import type { Contact } from '@/lib/types'
import { format } from 'date-fns'

const STATUS_STYLES: Record<string, string> = {
  lead: 'bg-blue-100 text-blue-700',
  prospect: 'bg-violet-100 text-violet-700',
  customer: 'bg-green-100 text-green-700',
  churned: 'bg-red-100 text-red-700',
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const palettes = ['bg-red-100 text-red-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700', 'bg-teal-100 text-teal-700']
  const color = palettes[name.charCodeAt(0) % palettes.length]
  const sz = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm'
  return (
    <div className={`${sz} ${color} rounded-full flex items-center justify-center font-semibold flex-shrink-0`}>
      {initials}
    </div>
  )
}

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams
  const userId = await requireUserId()

  const contacts = q
    ? await query<Contact>(`
        SELECT c.*, co.name as company_name FROM contacts c
        LEFT JOIN companies co ON c.company_id = co.id
        WHERE c.owner_id = $1
          AND (c.first_name ILIKE $2 OR c.last_name ILIKE $2 OR c.email ILIKE $2 OR co.name ILIKE $2)
        ORDER BY c.created_at DESC
      `, [userId, `%${q}%`])
    : await query<Contact>(`
        SELECT c.*, co.name as company_name FROM contacts c
        LEFT JOIN companies co ON c.company_id = co.id
        WHERE c.owner_id = $1
        ORDER BY c.created_at DESC
      `, [userId])

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contacts</h1>
          <p className="text-sm text-slate-500 mt-0.5">{contacts.length} contact{contacts.length !== 1 ? 's' : ''}</p>
        </div>
        <Link
          href="/contacts/new"
          className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Contact
        </Link>
      </div>

      {/* Search */}
      <form method="get" className="mb-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Search contacts…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 bg-white"
          />
        </div>
      </form>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50">
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-5 py-3">Name</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden md:table-cell">Contact</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden lg:table-cell">Company</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3">Status</th>
              <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wide px-4 py-3 hidden xl:table-cell">Added</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {contacts.map(contact => (
              <tr key={contact.id} className="hover:bg-slate-50 transition-colors group">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={`${contact.first_name} ${contact.last_name}`} />
                    <div>
                      <Link href={`/contacts/${contact.id}`} className="text-sm font-semibold text-slate-900 hover:text-amber-600 transition-colors">
                        {contact.first_name} {contact.last_name}
                      </Link>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden md:table-cell">
                  <div className="space-y-0.5">
                    {contact.email && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Mail className="w-3 h-3" />{contact.email}
                      </div>
                    )}
                    {contact.phone && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Phone className="w-3 h-3" />{contact.phone}
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 hidden lg:table-cell">
                  <span className="text-sm text-slate-600">{contact.company_name || '—'}</span>
                </td>
                <td className="px-4 py-3.5">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[contact.status]}`}>
                    {contact.status}
                  </span>
                </td>
                <td className="px-4 py-3.5 hidden xl:table-cell">
                  <span className="text-xs text-slate-400">{format(new Date(contact.created_at), 'MMM d, yyyy')}</span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <Link
                    href={`/contacts/${contact.id}/edit`}
                    className="text-xs text-slate-400 hover:text-amber-600 font-medium opacity-0 group-hover:opacity-100 transition"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {contacts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-slate-400">
                  {q ? `No contacts matching "${q}"` : 'No contacts yet. Add your first one!'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
