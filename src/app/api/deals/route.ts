import { one, optionalOwnedId, query, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const contactId = searchParams.get('contact_id')
  const companyId = searchParams.get('company_id')
  const userId = await requireUserId()

  let deals
  if (contactId) {
    deals = await query(`
      SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
      FROM deals d
      LEFT JOIN companies co ON d.company_id = co.id
      LEFT JOIN contacts c ON d.contact_id = c.id
      WHERE d.owner_id = $1 AND d.contact_id = $2 ORDER BY d.created_at DESC
    `, [userId, contactId])
  } else if (companyId) {
    deals = await query(`
      SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
      FROM deals d
      LEFT JOIN companies co ON d.company_id = co.id
      LEFT JOIN contacts c ON d.contact_id = c.id
      WHERE d.owner_id = $1 AND d.company_id = $2 ORDER BY d.created_at DESC
    `, [userId, companyId])
  } else {
    deals = await query(`
      SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
      FROM deals d
      LEFT JOIN companies co ON d.company_id = co.id
      LEFT JOIN contacts c ON d.contact_id = c.id
      WHERE d.owner_id = $1
      ORDER BY d.created_at DESC
    `, [userId])
  }

  return NextResponse.json(deals)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { title, value, stage, contact_id, company_id, close_date, description } = body

  if (!title?.trim()) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 })
  }

  const userId = await requireUserId()
  const id = uuidv4()
  let ownedContactId: string | null
  let ownedCompanyId: string | null

  try {
    ownedContactId = await optionalOwnedId('contacts', userId, contact_id, 'Contact')
    ownedCompanyId = await optionalOwnedId('companies', userId, company_id, 'Company')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid relation' }, { status: 400 })
  }

  await run(`
    INSERT INTO deals (id, owner_id, title, value, stage, contact_id, company_id, close_date, description)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `, [id, userId, title.trim(), value || 0, stage || 'prospecting', ownedContactId, ownedCompanyId, close_date || null, description || null])

  const deal = await one(`
    SELECT d.*, co.name as company_name, c.first_name || ' ' || c.last_name as contact_name
    FROM deals d
    LEFT JOIN companies co ON d.company_id = co.id
    LEFT JOIN contacts c ON d.contact_id = c.id
    WHERE d.owner_id = $1 AND d.id = $2
  `, [userId, id])
  return NextResponse.json(deal, { status: 201 })
}
