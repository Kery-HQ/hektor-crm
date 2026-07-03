import { one, run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  const company = await one(`
    SELECT co.*, COUNT(c.id)::int as contact_count FROM companies co
    LEFT JOIN contacts c ON c.company_id = co.id
    WHERE co.owner_id = $1 AND co.id = $2 GROUP BY co.id
  `, [userId, id])
  if (!company) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(company)
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const { name, industry, website, employee_count, email, phone, address, notes } = body
  const userId = await requireUserId()

  if (!name?.trim()) {
    return NextResponse.json({ error: 'Company name is required' }, { status: 400 })
  }

  await run(`
    UPDATE companies
    SET name = $3, industry = $4, website = $5, employee_count = $6,
        email = $7, phone = $8, address = $9, notes = $10,
        updated_at = now()
    WHERE owner_id = $1 AND id = $2
  `, [userId, id, name.trim(), industry || null, website || null, employee_count || null, email || null, phone || null, address || null, notes || null])

  const company = await one('SELECT * FROM companies WHERE owner_id = $1 AND id = $2', [userId, id])
  if (!company) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(company)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  await run('DELETE FROM companies WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json({ success: true })
}
