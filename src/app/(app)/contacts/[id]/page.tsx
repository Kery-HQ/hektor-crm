'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, Building2, Calendar, Edit, Trash2, Plus } from 'lucide-react'
import { format } from 'date-fns'
import type { Contact, Note, Deal } from '@/lib/types'

const STATUS_STYLES: Record<string, string> = {
  lead: 'bg-blue-100 text-blue-700',
  prospect: 'bg-violet-100 text-violet-700',
  customer: 'bg-green-100 text-green-700',
  churned: 'bg-red-100 text-red-700',
}
const STAGE_COLORS: Record<string, string> = {
  prospecting: 'bg-slate-100 text-slate-700',
  qualification: 'bg-blue-100 text-blue-700',
  proposal: 'bg-violet-100 text-violet-700',
  negotiation: 'bg-amber-100 text-amber-700',
  closed_won: 'bg-green-100 text-green-700',
  closed_lost: 'bg-red-100 text-red-700',
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const palettes = ['bg-red-100 text-red-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700']
  return (
    <div className={`w-14 h-14 rounded-full ${palettes[name.charCodeAt(0) % palettes.length]} flex items-center justify-center text-lg font-bold`}>
      {initials}
    </div>
  )
}

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [contact, setContact] = useState<Contact & { company_name?: string } | null>(null)
  const [notes, setNotes] = useState<Note[]>([])
  const [deals, setDeals] = useState<Deal[]>([])
  const [newNote, setNewNote] = useState('')
  const [addingNote, setAddingNote] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [c, n, d] = await Promise.all([
      fetch(`/api/contacts/${id}`).then(r => r.json()),
      fetch(`/api/notes?contact_id=${id}`).then(r => r.json()),
      fetch(`/api/deals?contact_id=${id}`).then(r => r.json()),
    ])
    setContact(c)
    setNotes(n)
    setDeals(d)
    setLoading(false)
  }, [id])

  useEffect(() => { void load() }, [load])

  async function deleteContact() {
    if (!confirm('Delete this contact? This cannot be undone.')) return
    await fetch(`/api/contacts/${id}`, { method: 'DELETE' })
    router.push('/contacts')
    router.refresh()
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!newNote.trim()) return
    setAddingNote(true)
    await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newNote, contact_id: id }),
    })
    setNewNote('')
    await load()
    setAddingNote(false)
  }

  async function deleteNote(noteId: string) {
    await fetch(`/api/notes/${noteId}`, { method: 'DELETE' })
    setNotes(n => n.filter(x => x.id !== noteId))
  }

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="w-5 h-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!contact) return (
    <div className="p-6 text-center text-slate-500">Contact not found.</div>
  )

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/contacts" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Contacts
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-4">
                <Avatar name={`${contact.first_name} ${contact.last_name}`} />
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{contact.first_name} {contact.last_name}</h1>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[contact.status]}`}>
                    {contact.status}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/contacts/${id}/edit`}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 transition"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  onClick={deleteContact}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 text-red-600 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4">
              {contact.email && (
                <div>
                  <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Mail className="w-3 h-3" /> Email</dt>
                  <dd className="text-sm text-slate-800">{contact.email}</dd>
                </div>
              )}
              {contact.phone && (
                <div>
                  <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Phone className="w-3 h-3" /> Phone</dt>
                  <dd className="text-sm text-slate-800">{contact.phone}</dd>
                </div>
              )}
              {contact.company_name && (
                <div>
                  <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Building2 className="w-3 h-3" /> Company</dt>
                  <dd className="text-sm text-slate-800">{contact.company_name}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Calendar className="w-3 h-3" /> Added</dt>
                <dd className="text-sm text-slate-800">{format(new Date(contact.created_at), 'MMM d, yyyy')}</dd>
              </div>
            </dl>

            {contact.notes && (
              <div className="mt-4 pt-4 border-t border-slate-50">
                <p className="text-xs text-slate-400 mb-1">Notes</p>
                <p className="text-sm text-slate-700 whitespace-pre-line">{contact.notes}</p>
              </div>
            )}
          </div>

          {/* Deals */}
          {deals.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
              <div className="px-5 py-4 border-b border-slate-50">
                <h2 className="font-semibold text-slate-800">Related Deals</h2>
              </div>
              <div className="divide-y divide-slate-50">
                {deals.map(deal => (
                  <div key={deal.id} className="px-5 py-3.5 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{deal.title}</p>
                      <p className="text-xs text-slate-400">{deal.close_date ? `Close: ${format(new Date(deal.close_date), 'MMM d, yyyy')}` : 'No close date'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">${deal.value.toLocaleString()}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STAGE_COLORS[deal.stage]}`}>{deal.stage.replace('_', ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-50">
              <h2 className="font-semibold text-slate-800">Activity & Notes</h2>
            </div>
            <div className="p-5">
              <form onSubmit={addNote} className="mb-4">
                <textarea
                  value={newNote}
                  onChange={e => setNewNote(e.target.value)}
                  placeholder="Add a note…"
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none mb-2"
                />
                <button
                  type="submit"
                  disabled={addingNote || !newNote.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Note
                </button>
              </form>

              <div className="space-y-3">
                {notes.map(note => (
                  <div key={note.id} className="group flex gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm text-slate-700 whitespace-pre-line">{note.content}</p>
                      <p className="text-xs text-slate-400 mt-1">{format(new Date(note.created_at), 'MMM d, yyyy · h:mm a')}</p>
                    </div>
                    <button
                      onClick={() => deleteNote(note.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {notes.length === 0 && (
                  <p className="text-sm text-slate-400 text-center py-2">No notes yet</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Link
                href={`/contacts/${id}/edit`}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg border border-slate-200 transition"
              >
                <Edit className="w-4 h-4 text-slate-400" /> Edit Contact
              </Link>
              <Link
                href={`/deals/new?contact_id=${id}`}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg border border-slate-200 transition"
              >
                <Plus className="w-4 h-4 text-slate-400" /> Create Deal
              </Link>
              <Link
                href={`/tasks?contact_id=${id}`}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 rounded-lg border border-slate-200 transition"
              >
                <Plus className="w-4 h-4 text-slate-400" /> Add Task
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Details</h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Deals</dt>
                <dd className="font-medium text-slate-800">{deals.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Notes</dt>
                <dd className="font-medium text-slate-800">{notes.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Member since</dt>
                <dd className="font-medium text-slate-800">{format(new Date(contact.created_at), 'MMM yyyy')}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
