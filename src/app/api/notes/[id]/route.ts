import { run } from '@/lib/db'
import { requireUserId } from '@/lib/auth'
import { NextResponse } from 'next/server'

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const userId = await requireUserId()
  await run('DELETE FROM notes WHERE owner_id = $1 AND id = $2', [userId, id])
  return NextResponse.json({ success: true })
}
