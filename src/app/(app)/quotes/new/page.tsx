'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus, Trash2, FileText } from 'lucide-react'
import type { Company, Contact } from '@/lib/types'

type LineItem = {
  id: string
  description: string
  quantity: string
  unitPrice: string
  discountPct: string
}

const TERMS = [
  { value: 'net_15', label: 'Net 15' },
  { value: 'net_30', label: 'Net 30' },
  { value: 'net_60', label: 'Net 60' },
  { value: 'due_on_receipt', label: 'Due on receipt' },
]

const TAX_RATE = 0.08

function money(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function blankItem(): LineItem {
  return { id: Math.random().toString(36).slice(2), description: '', quantity: '1', unitPrice: '', discountPct: '0' }
}

export default function NewQuotePage() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saved, setSaved] = useState<null | { reference: string; total: number; itemCount: number }>(null)

  const [form, setForm] = useState({
    title: '',
    companyId: '',
    contactId: '',
    validUntil: '',
    terms: 'net_30',
    poNumber: '',
    notes: '',
  })
  const [items, setItems] = useState<LineItem[]>([blankItem()])

  useEffect(() => {
    Promise.all([
      fetch('/api/companies').then(r => r.json()).catch(() => []),
      fetch('/api/contacts').then(r => r.json()).catch(() => []),
    ]).then(([cos, cs]) => {
      setCompanies(Array.isArray(cos) ? cos : [])
      setContacts(Array.isArray(cs) ? cs : [])
    })
  }, [])

  function set(key: keyof typeof form, value: string) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function setItem(id: string, key: keyof LineItem, value: string) {
    setItems(prev => prev.map(it => (it.id === id ? { ...it, [key]: value } : it)))
  }

  const totals = useMemo(() => {
    let subtotal = 0
    let discountTotal = 0
    for (const it of items) {
      const qty = Number(it.quantity) || 0
      const price = Number(it.unitPrice) || 0
      const disc = Number(it.discountPct) || 0
      const gross = qty * price
      subtotal += gross
      discountTotal += gross * (disc / 100)
    }
    const net = subtotal - discountTotal
    const tax = net * TAX_RATE
    return { subtotal, discountTotal, net, tax, total: net + tax }
  }, [items])

  function validate(): Record<string, string> {
    const next: Record<string, string> = {}
    if (!form.title.trim()) next.title = 'Quote title is required'
    if (!form.companyId) next.companyId = 'Select a company'
    if (!form.validUntil) next.validUntil = 'Set an expiry date'
    else if (new Date(form.validUntil) < new Date(new Date().toDateString())) {
      next.validUntil = 'Expiry date cannot be in the past'
    }
    items.forEach((it, idx) => {
      if (!it.description.trim()) next[`item_${idx}_description`] = 'Describe this line item'
      if (!(Number(it.quantity) > 0)) next[`item_${idx}_quantity`] = 'Quantity must be at least 1'
      if (!(Number(it.unitPrice) > 0)) next[`item_${idx}_unitPrice`] = 'Enter a unit price'
      const disc = Number(it.discountPct)
      if (Number.isNaN(disc) || disc < 0 || disc > 100) next[`item_${idx}_discountPct`] = 'Discount must be 0-100'
    })
    return next
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setSaved({
      reference: `Q-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      total: totals.total,
      itemCount: items.length,
    })
  }

  const err = (key: string) => (submitted ? errors[key] : undefined)

  if (saved) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6 text-green-600" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Quote created</h1>
          <p className="text-sm text-slate-500 mt-1">
            Reference <span className="font-mono font-medium text-slate-700">{saved.reference}</span>
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-4 text-left">
            <div className="rounded-lg border border-slate-100 p-3">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Line items</dt>
              <dd className="text-lg font-bold text-slate-900">{saved.itemCount}</dd>
            </div>
            <div className="rounded-lg border border-slate-100 p-3">
              <dt className="text-xs uppercase tracking-wide text-slate-400">Quote total</dt>
              <dd className="text-lg font-bold text-slate-900">{money(saved.total)}</dd>
            </div>
          </dl>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => { setSaved(null); setSubmitted(false); setItems([blankItem()]); setForm({ title: '', companyId: '', contactId: '', validUntil: '', terms: 'net_30', poNumber: '', notes: '' }) }}
              className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Create another
            </button>
            <Link href="/deals" className="px-5 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg">
              Back to deals
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <Link href="/deals" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-4">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Deals
        </Link>
        <h1 className="text-2xl font-bold text-slate-900">New Quote</h1>
        <p className="text-sm text-slate-500 mt-0.5">Build a priced quote with line items, discounts, and terms</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <section className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-5">
          <h2 className="text-sm font-semibold text-slate-900">Quote details</h2>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Quote Title <span className="text-red-500">*</span>
            </label>
            <input
              value={form.title}
              onChange={e => set('title', e.target.value)}
              placeholder="Q3 Platform Renewal"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
            />
            {err('title') && <p className="mt-1 text-xs text-red-600">{err('title')}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Company <span className="text-red-500">*</span>
              </label>
              <select
                value={form.companyId}
                onChange={e => set('companyId', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              >
                <option value="">Select company</option>
                {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {err('companyId') && <p className="mt-1 text-xs text-red-600">{err('companyId')}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact</label>
              <select
                value={form.contactId}
                onChange={e => set('contactId', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              >
                <option value="">Select contact</option>
                {contacts.map(c => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Valid until <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.validUntil}
                onChange={e => set('validUntil', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
              {err('validUntil') && <p className="mt-1 text-xs text-red-600">{err('validUntil')}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment terms</label>
              <select
                value={form.terms}
                onChange={e => set('terms', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              >
                {TERMS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">PO number</label>
              <input
                value={form.poNumber}
                onChange={e => set('poNumber', e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>
          </div>
        </section>

        <section className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Line items</h2>
            <button
              type="button"
              onClick={() => setItems(prev => [...prev, blankItem()])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Add line item
            </button>
          </div>

          <div className="space-y-4">
            {items.map((it, idx) => {
              const gross = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0)
              const lineTotal = gross - gross * ((Number(it.discountPct) || 0) / 100)
              return (
                <div key={it.id} className="rounded-lg border border-slate-100 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
                        <input
                          value={it.description}
                          onChange={e => setItem(it.id, 'description', e.target.value)}
                          placeholder="Platform licence — annual"
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                        />
                        {err(`item_${idx}_description`) && <p className="mt-1 text-xs text-red-600">{err(`item_${idx}_description`)}</p>}
                      </div>
                      <div className="grid grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={it.quantity}
                            onChange={e => setItem(it.id, 'quantity', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                          />
                          {err(`item_${idx}_quantity`) && <p className="mt-1 text-xs text-red-600">{err(`item_${idx}_quantity`)}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Unit price</label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={it.unitPrice}
                            onChange={e => setItem(it.id, 'unitPrice', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                          />
                          {err(`item_${idx}_unitPrice`) && <p className="mt-1 text-xs text-red-600">{err(`item_${idx}_unitPrice`)}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Discount %</label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={it.discountPct}
                            onChange={e => setItem(it.id, 'discountPct', e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                          />
                          {err(`item_${idx}_discountPct`) && <p className="mt-1 text-xs text-red-600">{err(`item_${idx}_discountPct`)}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">Line total</label>
                          <p className="px-3 py-2 text-sm font-semibold text-slate-900">{money(lineTotal)}</p>
                        </div>
                      </div>
                    </div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove line item ${idx + 1}`}
                        onClick={() => setItems(prev => prev.filter(x => x.id !== it.id))}
                        className="mt-6 p-1.5 text-slate-300 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <dl className="mt-6 space-y-2 border-t border-slate-100 pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Subtotal</dt>
              <dd className="font-medium text-slate-900">{money(totals.subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Discounts</dt>
              <dd className="font-medium text-slate-900">−{money(totals.discountTotal)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Tax (8%)</dt>
              <dd className="font-medium text-slate-900">{money(totals.tax)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <dt className="font-semibold text-slate-900">Quote total</dt>
              <dd className="text-lg font-bold text-slate-900">{money(totals.total)}</dd>
            </div>
          </dl>
        </section>

        <section className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
          <textarea
            value={form.notes}
            onChange={e => set('notes', e.target.value)}
            rows={3}
            placeholder="Anything the customer should know…"
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
          />
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link href="/deals" className="px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
            Cancel
          </Link>
          <button type="submit" className="px-5 py-2 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg">
            Create quote
          </button>
        </div>
      </form>
    </div>
  )
}
