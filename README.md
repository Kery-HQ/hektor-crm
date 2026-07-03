# Hektor CRM

Hektor CRM is a Next.js app intended to run as a normal production-like automation target:

- Real Clerk sign-up, sign-in, sessions, and sign-out
- Authenticated CRM routes only; public routes are `/login` and `/sign-up`
- Postgres persistence through `DATABASE_URL`
- Per-user CRM data scoped by the Clerk user id
- Automatic schema creation and starter data for each new authenticated user

## Vercel Setup

Vercel Postgres is no longer the database product for new apps. Use a Vercel Marketplace Postgres integration instead. Neon is the intended free-plan option for this project.

1. Create a Clerk application and enable the sign-up methods you want testers to use.
2. In Vercel, install a Marketplace Postgres provider such as Neon and connect it to this project.
3. Set these environment variables in Vercel:

```bash
DATABASE_URL=postgresql://...
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/
```

4. Deploy with Vercel's Next.js preset. The default build command is `npm run build`.

The app creates its tables on first authenticated access. When a new Clerk user first opens the app, Hektor creates that user's isolated workspace and seeds starter CRM records.

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

For local development with Vercel-managed environment variables:

```bash
vercel env pull .env.local
```

For a local Postgres database without SSL, add this to `.env.local`:

```bash
POSTGRES_SSL=disable
```

## Seeding

The web app has no public seed/reset endpoint. To reset one local or production workspace intentionally, use a real Clerk user id:

```bash
SEED_USER_ID=user_123 npm run seed
```

## Verification

```bash
npm run lint
npx tsc --noEmit
npm audit
npm run build
```
