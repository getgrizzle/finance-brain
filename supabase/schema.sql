-- Agency Profitability Dashboard - Database Schema
-- Run this in Supabase SQL Editor to set up the database

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- ENUM TYPES
-- ============================================

CREATE TYPE person_type AS ENUM (
  'in_house_uk',
  'in_house_remote',
  'freelancer_hourly',
  'freelancer_fixed'
);

-- ============================================
-- PEOPLE TABLE
-- ============================================

CREATE TABLE people (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT,
  type person_type NOT NULL,
  -- In-House UK fields
  annual_salary_gbp NUMERIC(12,2),
  employer_ni_pct NUMERIC(5,2) DEFAULT 13.8,
  pension_pct NUMERIC(5,2) DEFAULT 3.0,
  other_monthly_benefits_gbp NUMERIC(10,2) DEFAULT 0,
  -- In-House Remote fields
  country TEXT,
  annual_salary NUMERIC(12,2),
  salary_currency TEXT DEFAULT 'GBP',
  remote_monthly_fee_usd NUMERIC(10,2) DEFAULT 299,
  monthly_benefits_gbp NUMERIC(10,2) DEFAULT 0,
  exchange_rate_to_gbp NUMERIC(10,6) DEFAULT 1.0,
  -- Freelancer Hourly fields
  hourly_rate NUMERIC(10,2),
  hourly_rate_currency TEXT DEFAULT 'GBP',
  -- Shared fields
  clickup_user_id TEXT,
  active BOOLEAN DEFAULT true,
  start_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CLIENTS TABLE
-- ============================================

CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  clickup_folder_id TEXT UNIQUE,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- PROJECTS TABLE
-- ============================================

CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  project_id TEXT, -- ClickUp custom field "Project ID"
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  clickup_task_id TEXT UNIQUE,
  clickup_list_id TEXT,
  service_line TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- MONTHLY REVENUE TABLE
-- ============================================

CREATE TABLE monthly_revenue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
  month TEXT NOT NULL, -- Format: YYYY_MM
  amount_gbp NUMERIC(12,2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, month)
);

-- ============================================
-- TIME ENTRIES TABLE
-- ============================================

CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  person_id UUID REFERENCES people(id) ON DELETE SET NULL,
  clickup_user_id TEXT,
  clickup_task_id TEXT,
  clickup_subtask_id TEXT,
  clickup_entry_id TEXT UNIQUE,
  duration_ms BIGINT NOT NULL DEFAULT 0,
  hours NUMERIC(10,4) GENERATED ALWAYS AS (duration_ms / 3600000.0) STORED,
  budget_month TEXT, -- Format: YYYY_MM
  task_type TEXT, -- "Task", "Milestone", "Fixed Scope"
  subtask_name TEXT,
  entry_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- FREELANCER COSTS (Fixed Scope from ClickUp)
-- ============================================

CREATE TABLE freelancer_costs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  clickup_subtask_id TEXT,
  subtask_name TEXT,
  cost_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  budget_month TEXT, -- Format: YYYY_MM
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(clickup_subtask_id, budget_month)
);

-- ============================================
-- FIXED COSTS TABLE
-- ============================================

CREATE TABLE fixed_costs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  amount_gbp NUMERIC(10,2) NOT NULL,
  category TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- EXCHANGE RATES TABLE
-- ============================================

CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month TEXT NOT NULL, -- Format: YYYY_MM
  currency_from TEXT NOT NULL,
  currency_to TEXT NOT NULL DEFAULT 'GBP',
  rate NUMERIC(10,6) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(month, currency_from, currency_to)
);

-- Insert default USD→GBP rate
INSERT INTO exchange_rates (month, currency_from, currency_to, rate)
VALUES ('default', 'USD', 'GBP', 0.79);

-- ============================================
-- MONTHLY SNAPSHOTS TABLE
-- ============================================

CREATE TABLE monthly_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month TEXT NOT NULL UNIQUE,
  total_revenue NUMERIC(14,2) DEFAULT 0,
  total_project_costs NUMERIC(14,2) DEFAULT 0,
  total_people_costs NUMERIC(14,2) DEFAULT 0,
  total_fixed_costs NUMERIC(14,2) DEFAULT 0,
  net_profit NUMERIC(14,2) DEFAULT 0,
  profit_margin NUMERIC(8,2) DEFAULT 0,
  metrics_json JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- CLICKUP SYNC LOG
-- ============================================

CREATE TABLE clickup_sync_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sync_type TEXT NOT NULL, -- 'structure', 'time_entries', 'full'
  month TEXT,
  status TEXT NOT NULL DEFAULT 'running', -- 'running', 'completed', 'failed'
  details JSONB DEFAULT '{}',
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_people_clickup_user_id ON people(clickup_user_id);
CREATE INDEX idx_people_active ON people(active);
CREATE INDEX idx_projects_client_id ON projects(client_id);
CREATE INDEX idx_projects_clickup_task_id ON projects(clickup_task_id);
CREATE INDEX idx_time_entries_project_id ON time_entries(project_id);
CREATE INDEX idx_time_entries_person_id ON time_entries(person_id);
CREATE INDEX idx_time_entries_budget_month ON time_entries(budget_month);
CREATE INDEX idx_time_entries_clickup_entry_id ON time_entries(clickup_entry_id);
CREATE INDEX idx_freelancer_costs_project_id ON freelancer_costs(project_id);
CREATE INDEX idx_freelancer_costs_budget_month ON freelancer_costs(budget_month);
CREATE INDEX idx_monthly_revenue_client_month ON monthly_revenue(client_id, month);
CREATE INDEX idx_exchange_rates_month ON exchange_rates(month);

-- ============================================
-- ROW LEVEL SECURITY (basic - allow authenticated users)
-- ============================================

ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_revenue ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE freelancer_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE fixed_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE clickup_sync_log ENABLE ROW LEVEL SECURITY;

-- Policies: allow authenticated users full access (internal tool)
CREATE POLICY "Authenticated users can do everything" ON people FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON clients FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON projects FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON monthly_revenue FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON time_entries FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON freelancer_costs FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON fixed_costs FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON exchange_rates FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON monthly_snapshots FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated users can do everything" ON clickup_sync_log FOR ALL USING (auth.role() = 'authenticated');

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at BEFORE UPDATE ON people FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON monthly_revenue FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON fixed_costs FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON exchange_rates FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON monthly_snapshots FOR EACH ROW EXECUTE FUNCTION update_updated_at();
