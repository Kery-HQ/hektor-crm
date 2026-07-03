export interface Company {
  id: string
  name: string
  industry: string | null
  website: string | null
  employee_count: string | null
  email: string | null
  phone: string | null
  address: string | null
  notes: string | null
  contact_count?: number
  created_at: string
  updated_at: string
}

export interface Contact {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  company_id: string | null
  company_name?: string | null
  status: 'lead' | 'prospect' | 'customer' | 'churned'
  notes: string | null
  created_at: string
  updated_at: string
}

export type DealStage =
  | 'prospecting'
  | 'qualification'
  | 'proposal'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost'

export interface Deal {
  id: string
  title: string
  value: number
  stage: DealStage
  contact_id: string | null
  contact_name?: string | null
  company_id: string | null
  company_name?: string | null
  close_date: string | null
  description: string | null
  created_at: string
  updated_at: string
}

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'pending' | 'in_progress' | 'completed'

export interface Task {
  id: string
  title: string
  description: string | null
  due_date: string | null
  priority: TaskPriority
  status: TaskStatus
  contact_id: string | null
  contact_name?: string | null
  deal_id: string | null
  deal_title?: string | null
  created_at: string
  updated_at: string
}

export interface Note {
  id: string
  content: string
  contact_id: string | null
  company_id: string | null
  deal_id: string | null
  created_at: string
}
