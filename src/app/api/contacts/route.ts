import { one, optionalOwnedId, query, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')
  const companyId = searchParams.get('company_id')
  const userId = await requireUserId()

  let contacts
  if (companyId) {
    contacts = await query(`
      SELECT c.*, co.name as company_name FROM contacts c
      LEFT JOIN companies co ON c.company_id = co.id
      WHERE c.owner_id = $1 AND c.company_id = $2 ORDER BY c.created_at DESC
    `, [userId, companyId])
  } else if (q) {
    contacts = await query(`
      SELECT c.*, co.name as company_name FROM contacts c
      LEFT JOIN companies co ON c.company_id = co.id
      WHERE c.owner_id = $1 AND (c.first_name ILIKE $2 OR c.last_name ILIKE $2 OR c.email ILIKE $2)
      ORDER BY c.created_at DESC
    `, [userId, `%${q}%`])
  } else {
    contacts = await query(`
      SELECT c.*, co.name as company_name FROM contacts c
      LEFT JOIN companies co ON c.company_id = co.id
      WHERE c.owner_id = $1
      ORDER BY c.created_at DESC
    `, [userId])
  }

  return NextResponse.json(contacts)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { first_name, last_name, email, phone, company_id, status, notes } = body

  if (!first_name?.trim() || !last_name?.trim()) {
    return NextResponse.json({ error: 'First and last name are required' }, { status: 400 })
  }

  const userId = await requireUserId()
  const id = uuidv4()
  let ownedCompanyId: string | null

  try {
    ownedCompanyId = await optionalOwnedId('companies', userId, company_id, 'Company')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid company' }, { status: 400 })
  }

  await run(`
    INSERT INTO contacts (id, owner_id, first_name, last_name, email, phone, company_id, status, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `, [
    id,
    userId,
    first_name.trim(),
    last_name.trim(),
    email || null,
    phone || null,
    ownedCompanyId,
    status || 'lead',
    notes || null,
  ])

  const contact = await one('SELECT * FROM contacts WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json(contact, { status: 201 })
}
