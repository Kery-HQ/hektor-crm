import { closeDb, resetUserWorkspace } from '../src/lib/db'

const userId = process.env.SEED_USER_ID

if (!userId) {
  console.error('SEED_USER_ID is required. Use a real Clerk user id, for example: SEED_USER_ID=user_123 npm run seed')
  process.exit(1)
}

await resetUserWorkspace(userId)
await closeDb()

console.log(`Seeded workspace for ${userId}`)
