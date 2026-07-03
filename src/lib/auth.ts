import { auth } from '@clerk/nextjs/server'
import { ensureUserWorkspace } from '@/lib/db'

export async function requireUserId() {
  const { isAuthenticated, userId } = await auth()

  if (!isAuthenticated || !userId) {
    throw new Error('Unauthorized')
  }

  await ensureUserWorkspace(userId)
  return userId
}
