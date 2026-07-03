import { one, optionalOwnedId, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const userId = await requireUserId()

  const existing = await one<Record<string, unknown>>('SELECT * FROM tasks WHERE owner_id = $1 AND id = $2', [userId, id])
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = { ...existing, ...body }
  let ownedContactId: string | null
  let ownedDealId: string | null

  try {
    ownedContactId = await optionalOwnedId('contacts', userId, updated.contact_id, 'Contact')
    ownedDealId = await optionalOwnedId('deals', userId, updated.deal_id, 'Deal')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid relation' }, { status: 400 })
  }

  await run(`
    UPDATE tasks
    SET title = $3, description = $4, due_date = $5, priority = $6,
        status = $7, contact_id = $8, deal_id = $9, updated_at = now()
    WHERE owner_id = $1 AND id = $2
  `, [
    userId,
    id,
    updated.title,
    updated.description || null,
    updated.due_date || null,
    updated.priority,
    updated.status,
    ownedContactId,
    ownedDealId,
  ])

  const task = await one(`
    SELECT t.*, c.first_name || ' ' || c.last_name as contact_name, d.title as deal_title
    FROM tasks t
    LEFT JOIN contacts c ON t.contact_id = c.id
    LEFT JOIN deals d ON t.deal_id = d.id
    WHERE t.owner_id = $1 AND t.id = $2
  `, [userId, id])
  return NextResponse.json(task)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  await run('DELETE FROM tasks WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json({ success: true })
}
