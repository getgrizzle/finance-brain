export type PersonType = 'in_house_uk' | 'in_house_remote' | 'freelancer_hourly' | 'freelancer_fixed';

export interface Person {
  id: string;
  name: string;
  email: string | null;
  type: PersonType;
  // In-House UK
  annual_salary_gbp: number | null;
  employer_ni_pct: number | null;
  pension_pct: number | null;
  other_monthly_benefits_gbp: number | null;
  // In-House Remote
  country: string | null;
  annual_salary: number | null;
  salary_currency: string | null;
  remote_monthly_fee_usd: number | null;
  monthly_benefits_gbp: number | null;
  exchange_rate_to_gbp: number | null;
  // Freelancer Hourly
  hourly_rate: number | null;
  hourly_rate_currency: string | null;
  // Shared
  clickup_user_id: string | null;
  active: boolean;
  start_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  clickup_folder_id: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  name: string;
  project_id: string | null;
  client_id: string;
  clickup_task_id: string | null;
  clickup_list_id: string | null;
  service_line: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface MonthlyRevenue {
  id: string;
  client_id: string;
  month: string;
  amount_gbp: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  client?: Client;
}

export interface TimeEntry {
  id: string;
  project_id: string;
  person_id: string | null;
  clickup_user_id: string | null;
  clickup_task_id: string | null;
  clickup_subtask_id: string | null;
  clickup_entry_id: string | null;
  duration_ms: number;
  hours: number;
  budget_month: string | null;
  task_type: string | null;
  subtask_name: string | null;
  entry_date: string | null;
  created_at: string;
  person?: Person;
  project?: Project;
}

export interface FreelancerCost {
  id: string;
  project_id: string;
  clickup_subtask_id: string | null;
  subtask_name: string | null;
  cost_usd: number;
  budget_month: string | null;
  created_at: string;
}

export interface FixedCost {
  id: string;
  name: string;
  amount_gbp: number;
  category: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ExchangeRate {
  id: string;
  month: string;
  currency_from: string;
  currency_to: string;
  rate: number;
  created_at: string;
  updated_at: string;
}

export interface MonthlySnapshot {
  id: string;
  month: string;
  total_revenue: number;
  total_project_costs: number;
  total_people_costs: number;
  total_fixed_costs: number;
  net_profit: number;
  profit_margin: number;
  metrics_json: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface ClickUpSyncLog {
  id: string;
  sync_type: string;
  month: string | null;
  status: string;
  details: Record<string, unknown>;
  started_at: string;
  completed_at: string | null;
}

// Supabase Database type mapping
export interface Database {
  public: {
    Tables: {
      people: { Row: Person; Insert: Partial<Person> & { name: string; type: PersonType }; Update: Partial<Person> };
      clients: { Row: Client; Insert: Partial<Client> & { name: string }; Update: Partial<Client> };
      projects: { Row: Project; Insert: Partial<Project> & { name: string; client_id: string }; Update: Partial<Project> };
      monthly_revenue: { Row: MonthlyRevenue; Insert: Partial<MonthlyRevenue> & { client_id: string; month: string }; Update: Partial<MonthlyRevenue> };
      time_entries: { Row: TimeEntry; Insert: Partial<TimeEntry> & { project_id: string }; Update: Partial<TimeEntry> };
      freelancer_costs: { Row: FreelancerCost; Insert: Partial<FreelancerCost> & { project_id: string }; Update: Partial<FreelancerCost> };
      fixed_costs: { Row: FixedCost; Insert: Partial<FixedCost> & { name: string; amount_gbp: number }; Update: Partial<FixedCost> };
      exchange_rates: { Row: ExchangeRate; Insert: Partial<ExchangeRate> & { month: string; currency_from: string; rate: number }; Update: Partial<ExchangeRate> };
      monthly_snapshots: { Row: MonthlySnapshot; Insert: Partial<MonthlySnapshot> & { month: string }; Update: Partial<MonthlySnapshot> };
      clickup_sync_log: { Row: ClickUpSyncLog; Insert: Partial<ClickUpSyncLog> & { sync_type: string }; Update: Partial<ClickUpSyncLog> };
    };
  };
}
