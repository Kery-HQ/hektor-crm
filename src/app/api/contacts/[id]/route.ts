import { one, optionalOwnedId, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  const contact = await one(`
    SELECT c.*, co.name as company_name FROM contacts c
    LEFT JOIN companies co ON c.company_id = co.id
    WHERE c.owner_id = $1 AND c.id = $2
  `, [userId, id])
  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(contact)
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const { first_name, last_name, email, phone, company_id, status, notes } = body
  const userId = await requireUserId()

  if (!first_name?.trim() || !last_name?.trim()) {
    return NextResponse.json({ error: 'First and last name are required' }, { status: 400 })
  }

  let ownedCompanyId: string | null
  try {
    ownedCompanyId = await optionalOwnedId('companies', userId, company_id, 'Company')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid company' }, { status: 400 })
  }

  await run(`
    UPDATE contacts
    SET first_name = $3, last_name = $4, email = $5, phone = $6,
        company_id = $7, status = $8, notes = $9,
        updated_at = now()
    WHERE owner_id = $1 AND id = $2
  `, [
    userId,
    id,
    first_name.trim(),
    last_name.trim(),
    email || null,
    phone || null,
    ownedCompanyId,
    status,
    notes || null,
  ])

  const contact = await one(`
    SELECT c.*, co.name as company_name FROM contacts c
    LEFT JOIN companies co ON c.company_id = co.id
    WHERE c.owner_id = $1 AND c.id = $2
  `, [userId, id])
  if (!contact) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(contact)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  await run('DELETE FROM contacts WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json({ success: true })
}
