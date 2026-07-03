import { Pool, type PoolClient, type QueryResultRow } from 'pg'
import { v4 as uuidv4 } from 'uuid'

type DbExecutor = Pool | PoolClient

const globalForDb = globalThis as typeof globalThis & {
  hektorPool?: Pool
  hektorSchemaPromise?: Promise<void>
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required. Connect a Vercel Marketplace Postgres database before running Hektor CRM.')
  }

  if (!globalForDb.hektorPool) {
    const useSsl =
      process.env.POSTGRES_SSL === 'require' ||
      (process.env.NODE_ENV === 'production' && process.env.POSTGRES_SSL !== 'disable')

    globalForDb.hektorPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.POSTGRES_POOL_MAX ?? 3),
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    })
  }

  return globalForDb.hektorPool
}

async function initSchema() {
  const pool = getPool()

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_workspaces (
      user_id TEXT PRIMARY KEY,
      seeded_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS companies (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      industry TEXT,
      website TEXT,
      employee_count TEXT,
      email TEXT,
      phone TEXT,
      address TEXT,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'lead',
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      value DOUBLE PRECISION NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'prospecting',
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
      close_date DATE,
      description TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      due_date DATE,
      priority TEXT NOT NULL DEFAULT 'medium',
      status TEXT NOT NULL DEFAULT 'pending',
      contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
      deal_id TEXT REFERENCES deals(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      content TEXT NOT NULL,
      contact_id TEXT REFERENCES contacts(id) ON DELETE CASCADE,
      company_id TEXT REFERENCES companies(id) ON DELETE CASCADE,
      deal_id TEXT REFERENCES deals(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS companies_owner_created_idx ON companies(owner_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS contacts_owner_created_idx ON contacts(owner_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS contacts_owner_company_idx ON contacts(owner_id, company_id);
    CREATE INDEX IF NOT EXISTS deals_owner_created_idx ON deals(owner_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS deals_owner_contact_idx ON deals(owner_id, contact_id);
    CREATE INDEX IF NOT EXISTS deals_owner_company_idx ON deals(owner_id, company_id);
    CREATE INDEX IF NOT EXISTS tasks_owner_created_idx ON tasks(owner_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS notes_owner_contact_idx ON notes(owner_id, contact_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS notes_owner_company_idx ON notes(owner_id, company_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS notes_owner_deal_idx ON notes(owner_id, deal_id, created_at DESC);
  `)
}

export async function ensureSchema() {
  if (!globalForDb.hektorSchemaPromise) {
    globalForDb.hektorSchemaPromise = initSchema()
  }
  await globalForDb.hektorSchemaPromise
}

export async function query<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await ensureSchema()
  const result = await getPool().query<T>(text, params)
  return result.rows
}

export async function one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const rows = await query<T>(text, params)
  return rows[0] ?? null
}

export async function run(text: string, params: unknown[] = []) {
  await ensureSchema()
  await getPool().query(text, params)
}

export async function ensureUserWorkspace(userId: string) {
  await ensureSchema()

  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    const inserted = await client.query<{ user_id: string }>(
      `
        INSERT INTO user_workspaces (user_id)
        VALUES ($1)
        ON CONFLICT (user_id) DO NOTHING
        RETURNING user_id
      `,
      [userId],
    )

    if (inserted.rowCount) {
      await seedUserData(client, userId)
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function resetUserWorkspace(userId: string) {
  await ensureSchema()

  const client = await getPool().connect()
  try {
    await client.query('BEGIN')
    await clearUserData(client, userId)
    await client.query(
      `
        INSERT INTO user_workspaces (user_id, seeded_at)
        VALUES ($1, now())
        ON CONFLICT (user_id) DO UPDATE SET seeded_at = excluded.seeded_at
      `,
      [userId],
    )
    await seedUserData(client, userId)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

async function clearUserData(client: DbExecutor, userId: string) {
  await client.query('DELETE FROM notes WHERE owner_id = $1', [userId])
  await client.query('DELETE FROM tasks WHERE owner_id = $1', [userId])
  await client.query('DELETE FROM deals WHERE owner_id = $1', [userId])
  await client.query('DELETE FROM contacts WHERE owner_id = $1', [userId])
  await client.query('DELETE FROM companies WHERE owner_id = $1', [userId])
}

async function seedUserData(client: DbExecutor, ownerId: string) {
  const companies = [
    { id: uuidv4(), name: 'Acme Technologies', industry: 'Technology', website: 'https://acme.io', employee_count: '201-1000', email: 'hello@acme.io', phone: '(415) 555-0100', address: '100 Market St, San Francisco, CA' },
    { id: uuidv4(), name: 'Bright Marketing Co', industry: 'Marketing', website: 'https://brightmarketing.com', employee_count: '51-200', email: 'info@brightmarketing.com', phone: '(212) 555-0200', address: '350 Fifth Ave, New York, NY' },
    { id: uuidv4(), name: 'CloudPeak Systems', industry: 'SaaS / Cloud', website: 'https://cloudpeak.io', employee_count: '1000+', email: 'contact@cloudpeak.io', phone: '(206) 555-0300', address: '1 Microsoft Way, Seattle, WA' },
    { id: uuidv4(), name: 'Delta Finance Group', industry: 'Finance', website: 'https://deltafinance.co', employee_count: '11-50', email: 'team@deltafinance.co', phone: '(312) 555-0400', address: '233 S Wacker Dr, Chicago, IL' },
    { id: uuidv4(), name: 'Elevate Consulting', industry: 'Consulting', website: 'https://elevateconsulting.com', employee_count: '11-50', email: 'hello@elevateconsulting.com', phone: '(617) 555-0500', address: '200 State St, Boston, MA' },
  ]

  for (const company of companies) {
    await client.query(
      `
        INSERT INTO companies (id, owner_id, name, industry, website, employee_count, email, phone, address)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        company.id,
        ownerId,
        company.name,
        company.industry,
        company.website,
        company.employee_count,
        company.email,
        company.phone,
        company.address,
      ],
    )
  }

  const [acme, bright, cloud, delta, elevate] = companies
  const contacts = [
    { id: uuidv4(), first_name: 'Sarah', last_name: 'Chen', email: 'sarah.chen@acme.io', phone: '(415) 555-1001', company_id: acme.id, status: 'customer' },
    { id: uuidv4(), first_name: 'Michael', last_name: 'Torres', email: 'm.torres@acme.io', phone: '(415) 555-1002', company_id: acme.id, status: 'customer' },
    { id: uuidv4(), first_name: 'Alex', last_name: 'Thompson', email: 'alex.t@acme.io', phone: '(415) 555-1003', company_id: acme.id, status: 'churned' },
    { id: uuidv4(), first_name: 'Emma', last_name: 'Wilson', email: 'e.wilson@brightmarketing.com', phone: '(212) 555-2001', company_id: bright.id, status: 'prospect' },
    { id: uuidv4(), first_name: 'James', last_name: 'Rodriguez', email: 'j.rod@brightmarketing.com', phone: '(212) 555-2002', company_id: bright.id, status: 'lead' },
    { id: uuidv4(), first_name: 'Priya', last_name: 'Patel', email: 'p.patel@cloudpeak.io', phone: '(206) 555-3001', company_id: cloud.id, status: 'customer' },
    { id: uuidv4(), first_name: 'David', last_name: 'Kim', email: 'd.kim@cloudpeak.io', phone: '(206) 555-3002', company_id: cloud.id, status: 'prospect' },
    { id: uuidv4(), first_name: 'Amanda', last_name: 'Foster', email: 'a.foster@deltafinance.co', phone: '(312) 555-4001', company_id: delta.id, status: 'lead' },
    { id: uuidv4(), first_name: 'Robert', last_name: 'Hayes', email: 'r.hayes@deltafinance.co', phone: '(312) 555-4002', company_id: delta.id, status: 'customer' },
    { id: uuidv4(), first_name: 'Lisa', last_name: 'Park', email: 'l.park@elevateconsulting.com', phone: '(617) 555-5001', company_id: elevate.id, status: 'prospect' },
    { id: uuidv4(), first_name: 'Chris', last_name: 'Johnson', email: 'c.johnson@elevateconsulting.com', phone: '(617) 555-5002', company_id: elevate.id, status: 'lead' },
    { id: uuidv4(), first_name: 'Nina', last_name: 'Martinez', email: 'nina.m@gmail.com', phone: '(305) 555-6001', company_id: null, status: 'lead' },
  ]

  for (const contact of contacts) {
    await client.query(
      `
        INSERT INTO contacts (id, owner_id, first_name, last_name, email, phone, company_id, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `,
      [
        contact.id,
        ownerId,
        contact.first_name,
        contact.last_name,
        contact.email,
        contact.phone,
        contact.company_id,
        contact.status,
      ],
    )
  }

  const [sarah, michael, , emma, james, priya, david, amanda, robert, lisa] = contacts
  const deals = [
    { id: uuidv4(), title: 'Enterprise License Renewal', value: 125000, stage: 'closed_won', contact_id: sarah.id, company_id: acme.id, close_date: '2025-12-31', description: 'Annual enterprise license renewal for 500 seats.' },
    { id: uuidv4(), title: 'Marketing Suite Upgrade', value: 45000, stage: 'negotiation', contact_id: emma.id, company_id: bright.id, close_date: '2026-03-15', description: 'Upgrading from starter to professional marketing suite.' },
    { id: uuidv4(), title: 'Cloud Migration Project', value: 285000, stage: 'proposal', contact_id: priya.id, company_id: cloud.id, close_date: '2026-04-30', description: 'Full cloud migration for 3 data centers.' },
    { id: uuidv4(), title: 'Financial Analytics Dashboard', value: 38500, stage: 'qualification', contact_id: amanda.id, company_id: delta.id, close_date: '2026-05-20', description: 'Custom analytics dashboard for trading floor.' },
    { id: uuidv4(), title: 'Strategy Consulting Retainer', value: 72000, stage: 'prospecting', contact_id: lisa.id, company_id: elevate.id, close_date: '2026-06-30', description: 'Monthly strategy consulting retainer.' },
    { id: uuidv4(), title: 'Data Analytics Platform', value: 95000, stage: 'closed_won', contact_id: michael.id, company_id: acme.id, close_date: '2025-11-30', description: 'Real-time data analytics platform deployment.' },
    { id: uuidv4(), title: 'CRM Integration Services', value: 22000, stage: 'closed_lost', contact_id: james.id, company_id: bright.id, close_date: '2025-10-31', description: 'CRM integration with existing marketing stack. Lost to competitor.' },
    { id: uuidv4(), title: 'API Integration Package', value: 15500, stage: 'qualification', contact_id: david.id, company_id: cloud.id, close_date: '2026-04-15', description: 'REST API integration package.' },
    { id: uuidv4(), title: 'Performance Audit and Roadmap', value: 18000, stage: 'proposal', contact_id: robert.id, company_id: delta.id, close_date: '2026-05-10', description: 'Infrastructure performance audit with improvement roadmap.' },
  ]

  for (const deal of deals) {
    await client.query(
      `
        INSERT INTO deals (id, owner_id, title, value, stage, contact_id, company_id, close_date, description)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        deal.id,
        ownerId,
        deal.title,
        deal.value,
        deal.stage,
        deal.contact_id,
        deal.company_id,
        deal.close_date,
        deal.description,
      ],
    )
  }

  const [deal1, deal2, deal3] = deals
  const tasks = [
    { id: uuidv4(), title: 'Follow up with Sarah Chen on renewal contract', description: 'Check contract signing status and send reminder', due_date: '2026-04-30', priority: 'high', status: 'in_progress', contact_id: sarah.id, deal_id: deal1.id },
    { id: uuidv4(), title: 'Prepare technical proposal for CloudPeak', description: 'Include architecture diagrams and timeline', due_date: '2026-05-05', priority: 'high', status: 'pending', contact_id: priya.id, deal_id: deal3.id },
    { id: uuidv4(), title: 'Schedule demo call with Delta Finance team', description: 'Confirm availability for week of May 6th', due_date: '2026-05-02', priority: 'medium', status: 'pending', contact_id: amanda.id, deal_id: null },
    { id: uuidv4(), title: 'Send final signed contract to Acme', description: null, due_date: '2026-04-15', priority: 'medium', status: 'completed', contact_id: michael.id, deal_id: null },
    { id: uuidv4(), title: 'Review marketing requirements document', description: 'Emma sent over requirements doc, needs review', due_date: '2026-05-08', priority: 'low', status: 'pending', contact_id: emma.id, deal_id: deal2.id },
    { id: uuidv4(), title: 'Schedule onboarding call for new Acme accounts', description: 'Set up initial onboarding for Sarah and Michael', due_date: '2026-04-28', priority: 'medium', status: 'in_progress', contact_id: sarah.id, deal_id: null },
    { id: uuidv4(), title: 'Update deal notes for Bright Marketing negotiation', description: null, due_date: '2026-04-29', priority: 'low', status: 'pending', contact_id: james.id, deal_id: deal2.id },
    { id: uuidv4(), title: 'Send updated pricing sheet to Emma Wilson', description: 'Include volume discount options', due_date: '2026-05-01', priority: 'medium', status: 'pending', contact_id: emma.id, deal_id: null },
    { id: uuidv4(), title: 'Complete discovery questionnaire for Lisa Park', description: 'Fill out pre-sales questionnaire before first call', due_date: '2026-05-12', priority: 'high', status: 'pending', contact_id: lisa.id, deal_id: null },
    { id: uuidv4(), title: 'Final review of Cloud Migration proposal doc', description: null, due_date: '2026-04-20', priority: 'medium', status: 'completed', contact_id: priya.id, deal_id: deal3.id },
  ]

  for (const task of tasks) {
    await client.query(
      `
        INSERT INTO tasks (id, owner_id, title, description, due_date, priority, status, contact_id, deal_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        task.id,
        ownerId,
        task.title,
        task.description,
        task.due_date,
        task.priority,
        task.status,
        task.contact_id,
        task.deal_id,
      ],
    )
  }

  const notes = [
    { contact_id: sarah.id, company_id: null, deal_id: null, content: 'Met Sarah at SaaStr 2025. Very interested in expanding their license. Decision maker is VP of Engineering.' },
    { contact_id: sarah.id, company_id: null, deal_id: deal1.id, content: 'Contract review completed. Legal team approved. Waiting for CFO signature.' },
    { contact_id: michael.id, company_id: null, deal_id: null, content: 'Michael is the technical lead. Prefers detailed documentation. Send architecture diagrams before any call.' },
    { contact_id: emma.id, company_id: null, deal_id: null, content: 'Emma is evaluating 3 vendors. Our pricing is competitive. Key differentiator is our support model.' },
    { contact_id: priya.id, company_id: null, deal_id: deal3.id, content: 'CloudPeak has a hard deadline of Q2 end. They need the migration complete before their Series B closes.' },
    { contact_id: priya.id, company_id: null, deal_id: null, content: 'Priya is the project owner. Her team has 4 engineers available for the migration. Prefers weekly check-ins.' },
    { contact_id: null, company_id: acme.id, deal_id: null, content: 'Acme is expanding to APAC next year. Opportunity for international licensing deal in Q4.' },
    { contact_id: null, company_id: bright.id, deal_id: null, content: 'Bright Marketing recently hired a new CMO. Good opportunity to reconnect and present updated product roadmap.' },
    { contact_id: null, company_id: cloud.id, deal_id: null, content: 'CloudPeak is Series A funded ($15M). Rapid growth mode. Budget approved through Q3.' },
    { contact_id: amanda.id, company_id: null, deal_id: null, content: 'Amanda is cautious after a bad vendor experience last year. Build trust slowly and start with a pilot.' },
    { contact_id: null, company_id: delta.id, deal_id: null, content: 'Delta Finance is regulated by SEC. Any data solution must be SOC2 compliant. Confirm certification before next call.' },
    { contact_id: lisa.id, company_id: null, deal_id: null, content: 'Lisa saw our case study on HBR. She reached out directly. High intent lead.' },
    { contact_id: null, company_id: elevate.id, deal_id: null, content: 'Elevate is looking to productize their consulting methodology. Focus on outcomes, not the software.' },
    { contact_id: emma.id, company_id: null, deal_id: deal2.id, content: 'Sent pricing proposal. Emma shared with their CFO. Follow up end of month.' },
    { contact_id: robert.id, company_id: null, deal_id: null, content: 'Robert is the CTO at Delta. Very technical. Wants to see code quality before signing off.' },
  ]

  for (const note of notes) {
    await client.query(
      `
        INSERT INTO notes (id, owner_id, content, contact_id, company_id, deal_id)
        VALUES ($1, $2, $3, $4, $5, $6)
      `,
      [uuidv4(), ownerId, note.content, note.contact_id, note.company_id, note.deal_id],
    )
  }
}

const OWNED_TABLES = {
  companies: 'companies',
  contacts: 'contacts',
  deals: 'deals',
} as const

export async function optionalOwnedId(
  table: keyof typeof OWNED_TABLES,
  userId: string,
  id: unknown,
  label: string,
) {
  if (!id) return null
  if (typeof id !== 'string') throw new Error(`${label} is invalid`)

  const row = await one<{ id: string }>(
    `SELECT id FROM ${OWNED_TABLES[table]} WHERE owner_id = $1 AND id = $2`,
    [userId, id],
  )
  if (!row) throw new Error(`${label} was not found`)
  return id
}

export async function closeDb() {
  if (globalForDb.hektorPool) {
    await globalForDb.hektorPool.end()
    globalForDb.hektorPool = undefined
    globalForDb.hektorSchemaPromise = undefined
  }
}
