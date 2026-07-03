import { one, optionalOwnedId, query, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const contactId = searchParams.get('contact_id')
  const companyId = searchParams.get('company_id')
  const dealId = searchParams.get('deal_id')
  const userId = await requireUserId()

  let notes
  if (contactId) {
    notes = await query('SELECT * FROM notes WHERE owner_id = $1 AND contact_id = $2 ORDER BY created_at DESC', [userId, contactId])
  } else if (companyId) {
    notes = await query('SELECT * FROM notes WHERE owner_id = $1 AND company_id = $2 ORDER BY created_at DESC', [userId, companyId])
  } else if (dealId) {
    notes = await query('SELECT * FROM notes WHERE owner_id = $1 AND deal_id = $2 ORDER BY created_at DESC', [userId, dealId])
  } else {
    notes = await query('SELECT * FROM notes WHERE owner_id = $1 ORDER BY created_at DESC', [userId])
  }

  return NextResponse.json(notes)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { content, contact_id, company_id, deal_id } = body

  if (!content?.trim()) {
    return NextResponse.json({ error: 'Content is required' }, { status: 400 })
  }

  const userId = await requireUserId()
  const id = uuidv4()
  let ownedContactId: string | null
  let ownedCompanyId: string | null
  let ownedDealId: string | null

  try {
    ownedContactId = await optionalOwnedId('contacts', userId, contact_id, 'Contact')
    ownedCompanyId = await optionalOwnedId('companies', userId, company_id, 'Company')
    ownedDealId = await optionalOwnedId('deals', userId, deal_id, 'Deal')
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Invalid relation' }, { status: 400 })
  }

  await run(`
    INSERT INTO notes (id, owner_id, content, contact_id, company_id, deal_id)
    VALUES ($1, $2, $3, $4, $5, $6)
  `, [id, userId, content.trim(), ownedContactId, ownedCompanyId, ownedDealId])

  const note = await one('SELECT * FROM notes WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json(note, { status: 201 })
}
