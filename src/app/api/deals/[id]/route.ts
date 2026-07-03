import { one, optionalOwnedId, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  const deal = await one(`
    SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
    FROM deals d
    LEFT JOIN companies co ON d.company_id = co.id
    LEFT JOIN contacts c ON d.contact_id = c.id
    WHERE d.owner_id = $1 AND d.id = $2
  `, [userId, id])
  if (!deal) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(deal)
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const userId = await requireUserId()

  const existing = await one<Record<string, unknown>>('SELECT * FROM deals WHERE owner_id = $1 AND id = $2', [userId, id])
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = { ...existing, ...body }
  let ownedContactId: string | null
  let ownedCompanyId: string | null

  try {
    ownedContactId = await optionalOwnedId('contacts', userId, updated.contact_id, 'Contact')
    ownedCompanyId = await optionalOwnedId('companies', userId, updated.company_id, 'Company')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid relation' }, { status: 400 })
  }

  await run(`
    UPDATE deals
    SET title = $3, value = $4, stage = $5, contact_id = $6, company_id = $7,
        close_date = $8, description = $9, updated_at = now()
    WHERE owner_id = $1 AND id = $2
  `, [
    userId,
    id,
    updated.title,
    updated.value,
    updated.stage,
    ownedContactId,
    ownedCompanyId,
    updated.close_date || null,
    updated.description || null,
  ])

  const deal = await one(`
    SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
    FROM deals d
    LEFT JOIN companies co ON d.company_id = co.id
    LEFT JOIN contacts c ON d.contact_id = c.id
    WHERE d.owner_id = $1 AND d.id = $2
  `, [userId, id])
  return NextResponse.json(deal)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  await run('DELETE FROM deals WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json({ success: true })
}
