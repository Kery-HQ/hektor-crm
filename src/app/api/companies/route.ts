import { one, query, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { v4 as uuidv4 } from 'uuid'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q')
  const userId = await requireUserId()

  const companies = q
    ? await query(`
        SELECT co.*, COUNT(c.id)::int as contact_count FROM companies co
        LEFT JOIN contacts c ON c.company_id = co.id
        WHERE co.owner_id = $1 AND (co.name ILIKE $2 OR co.industry ILIKE $2)
        GROUP BY co.id ORDER BY co.created_at DESC
      `, [userId, `%${q}%`])
    : await query(`
        SELECT co.*, COUNT(c.id)::int as contact_count FROM companies co
        LEFT JOIN contacts c ON c.company_id = co.id
        WHERE co.owner_id = $1
        GROUP BY co.id ORDER BY co.created_at DESC
      `, [userId])

  return NextResponse.json(companies)
}

export async function POST(req: Request) {
  const body = await req.json()
  const { name, industry, website, employee_count, email, phone, address, notes } = body

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Company name is required' }, { status: 400 })
  }

  const userId = await requireUserId()
  const id = uuidv4()

  await run(`
    INSERT INTO companies (id, owner_id, name, industry, website, employee_count, email, phone, address, notes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
  `, [id, userId, name.trim(), industry || null, website || null, employee_count || null, email || null, phone || null, address || null, notes || null])

  const company = await one('SELECT * FROM companies WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json(company, { status: 201 })
}
