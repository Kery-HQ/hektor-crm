import { one, optionalOwnedId, query, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const contactId = searchParams.get('contact_id')
  const status = searchParams.get('status')
  const userId = await requireUserId()

  let sqlText = `
    SELECT t.*, c.first_name || ' ' || c.last_name as contact_name, d.title as deal_title
    FROM tasks t
    LEFT JOIN contacts c ON t.contact_id = c.id
    LEFT JOIN deals d ON t.deal_id = d.id
  `
  const conditions: string[] = ['t.owner_id = $1']
  const params: string[] = [userId]

  if (contactId) { params.push(contactId); conditions.push(`t.contact_id = $${params.length}`) }
  if (status) { params.push(status); conditions.push(`t.status = $${params.length}`) }
  if (conditions.length) sqlText += ' WHERE ' + conditions.join(' AND ')
  sqlText += ' ORDER BY t.created_at DESC'

  const tasks = await query(sqlText, params)
  return NextResponse.json(tasks)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { title, description, due_date, priority, status, contact_id, deal_id } = body

  if (!title?.trim()) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }

  const userId = await requireUserId()
  const id = uuidv4()
  let ownedContactId: string | null
  let ownedDealId: string | null

  try {
    ownedContactId = await optionalOwnedId('contacts', userId, contact_id, 'Contact')
    ownedDealId = await optionalOwnedId('deals', userId, deal_id, 'Deal')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid relation' }, { status: 400 })
  }

  await run(`
    INSERT INTO tasks (id, owner_id, title, description, due_date, priority, status, contact_id, deal_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `, [id, userId, title.trim(), description || null, due_date || null, priority || 'medium', status || 'pending', ownedContactId, ownedDealId])

  const task = await one(`
    SELECT t.*, c.first_name || ' ' || c.last_name as contact_name, d.title as deal_title
    FROM tasks t
    LEFT JOIN contacts c ON t.contact_id = c.id
    LEFT JOIN deals d ON t.deal_id = d.id
    WHERE t.owner_id = $1 AND t.id = $2
  `, [userId, id])
  return NextResponse.json(task, { status: 201 })
}
