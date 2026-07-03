'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Globe, Mail, Phone, MapPin, Users, Trash2, Plus, Edit } from 'lucide-react'
import { format } from 'date-fns'
import type { Company, Contact, Note } from '@/lib/types'

const STATUS_STYLES: Record<string, string> = {
  lead: 'bg-blue-100 text-blue-700',
  prospect: 'bg-violet-100 text-violet-700',
  customer: 'bg-green-100 text-green-700',
  churned: 'bg-red-100 text-red-700',
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
  const palettes = ['bg-red-100 text-red-700', 'bg-blue-100 text-blue-700', 'bg-green-100 text-green-700', 'bg-violet-100 text-violet-700', 'bg-orange-100 text-orange-700']
  return (
    <div className={`w-8 h-8 rounded-full ${palettes[name.charCodeAt(0) % palettes.length]} flex items-center justify-center text-xs font-semibold`}>
      {initials}
    </div>
  )
}

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [company, setCompany] = useState<Company | null>(null)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [newNote, setNewNote] = useState('')
  const [addingNote, setAddingNote] = useState(false)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState<Partial<Company>>({})
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const [c, cs, n] = await Promise.all([
      fetch(`/api/companies/${id}`).then(r => r.json()),
      fetch(`/api/contacts?company_id=${id}`).then(r => r.json()),
      fetch(`/api/notes?company_id=${id}`).then(r => r.json()),
    ])
    setCompany(c)
    setEditForm(c)
    setContacts(cs)
    setNotes(n)
    setLoading(false)
  }, [id])

  useEffect(() => { void load() }, [load])

  async function deleteCompany() {
    if (!confirm('Delete this company? Contacts will be unlinked.')) return
    await fetch(`/api/companies/${id}`, { method: 'DELETE' })
    router.push('/companies')
    router.refresh()
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    await fetch(`/api/companies/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    })
    await load()
    setEditMode(false)
    setSaving(false)
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!newNote.trim()) return
    setAddingNote(true)
    await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newNote, company_id: id }),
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
  if (!company) return <div className="p-6 text-center text-slate-500">Company not found.</div>

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/companies" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Companies
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Company card */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
            {!editMode ? (
              <>
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
                      <span className="text-amber-700 text-xl font-bold">{company.name[0]}</span>
                    </div>
                    <div>
                      <h1 className="text-xl font-bold text-slate-900">{company.name}</h1>
                      {company.industry && <p className="text-sm text-slate-500">{company.industry}</p>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEditMode(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 transition"
                    >
                      <Edit className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      onClick={deleteCompany}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium border border-red-200 rounded-lg hover:bg-red-50 text-red-600 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  {company.website && (
                    <div>
                      <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Globe className="w-3 h-3" /> Website</dt>
                      <dd><a href={company.website} target="_blank" rel="noopener noreferrer" className="text-amber-600 hover:underline">{company.website.replace(/^https?:\/\//, '')}</a></dd>
                    </div>
                  )}
                  {company.email && (
                    <div>
                      <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Mail className="w-3 h-3" /> Email</dt>
                      <dd className="text-slate-800">{company.email}</dd>
                    </div>
                  )}
                  {company.phone && (
                    <div>
                      <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Phone className="w-3 h-3" /> Phone</dt>
                      <dd className="text-slate-800">{company.phone}</dd>
                    </div>
                  )}
                  {company.employee_count && (
                    <div>
                      <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><Users className="w-3 h-3" /> Size</dt>
                      <dd className="text-slate-800">{company.employee_count} employees</dd>
                    </div>
                  )}
                  {company.address && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-400 flex items-center gap-1 mb-1"><MapPin className="w-3 h-3" /> Address</dt>
                      <dd className="text-slate-800">{company.address}</dd>
                    </div>
                  )}
                </dl>
                {company.notes && (
                  <div className="mt-4 pt-4 border-t border-slate-50">
                    <p className="text-xs text-slate-400 mb-1">Notes</p>
                    <p className="text-sm text-slate-700">{company.notes}</p>
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={saveEdit} className="space-y-4">
                <h2 className="font-semibold text-slate-800">Edit Company</h2>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                  <input value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Industry</label>
                    <input value={editForm.industry || ''} onChange={e => setEditForm(f => ({ ...f, industry: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Website</label>
                    <input value={editForm.website || ''} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                  <textarea value={editForm.notes || ''} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none" />
                </div>
                <div className="flex gap-3">
                  <button type="submit" disabled={saving}
                    className="px-4 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition disabled:opacity-60">
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button type="button" onClick={() => setEditMode(false)}
                    className="px-4 py-2 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 transition">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Contacts */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-50 flex items-center justify-between">
              <h2 className="font-semibold text-slate-800">Contacts ({contacts.length})</h2>
              <Link href={`/contacts/new`} className="text-xs text-amber-600 hover:text-amber-700 font-medium">
                + Add Contact
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {contacts.map(c => (
                <Link key={c.id} href={`/contacts/${c.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                  <Avatar name={`${c.first_name} ${c.last_name}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-800">{c.first_name} {c.last_name}</p>
                    <p className="text-xs text-slate-400">{c.email || '—'}</p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${STATUS_STYLES[c.status]}`}>{c.status}</span>
                </Link>
              ))}
              {contacts.length === 0 && (
                <p className="px-5 py-6 text-sm text-slate-400 text-center">No contacts linked</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className="px-5 py-4 border-b border-slate-50">
              <h2 className="font-semibold text-slate-800">Notes</h2>
            </div>
            <div className="p-5">
              <form onSubmit={addNote} className="mb-4">
                <textarea value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a note…" rows={2}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none mb-2" />
                <button type="submit" disabled={addingNote || !newNote.trim()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition disabled:opacity-50">
                  <Plus className="w-3.5 h-3.5" /> Add Note
                </button>
              </form>
              <div className="space-y-3">
                {notes.map(note => (
                  <div key={note.id} className="group flex gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex-1">
                      <p className="text-sm text-slate-700">{note.content}</p>
                      <p className="text-xs text-slate-400 mt-1">{format(new Date(note.created_at), 'MMM d, yyyy · h:mm a')}</p>
                    </div>
                    <button onClick={() => deleteNote(note.id)} className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {notes.length === 0 && <p className="text-sm text-slate-400 text-center py-2">No notes yet</p>}
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Details</h3>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Contacts</dt>
                <dd className="font-medium text-slate-800">{contacts.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Notes</dt>
                <dd className="font-medium text-slate-800">{notes.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Added</dt>
                <dd className="font-medium text-slate-800">{format(new Date(company.created_at), 'MMM d, yyyy')}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </div>
  )
}
