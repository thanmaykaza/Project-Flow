-- ============================================================
-- ProjectFlow — Test Management Schema
-- Bulletproof: safe to run any number of times, any order.
-- Paste into Supabase → SQL Editor and click Run.
-- ============================================================

-- 1. TABLES
create table if not exists test_cases (
  id uuid default gen_random_uuid() primary key,
  issue_id uuid references issues(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  preconditions text default '',
  steps jsonb default '[]'::jsonb,
  expected_result text default '',
  reporter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists test_cycles (
  id uuid default gen_random_uuid() primary key,
  project_id uuid not null references projects(id) on delete cascade,
  name text not null,
  description text default '',
  status text not null default 'planning' check (status in ('planning','active','completed','archived')),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists test_cycle_cases (
  id uuid default gen_random_uuid() primary key,
  cycle_id uuid not null references test_cycles(id) on delete cascade,
  test_case_id uuid not null references test_cases(id) on delete cascade,
  status text not null default 'not_run' check (status in ('not_run','pass','fail','blocked','skipped')),
  notes text default '',
  executed_at timestamptz,
  executed_by uuid references auth.users(id) on delete set null,
  unique (cycle_id, test_case_id)
);

-- 2. RLS
alter table test_cases       enable row level security;
alter table test_cycles      enable row level security;
alter table test_cycle_cases enable row level security;

-- 3. POLICIES — drop every known old name, then create canonical ones
do $$
declare r record;
begin
  for r in (
    select policyname, tablename
    from pg_policies
    where schemaname = 'public' and tablename in ('test_cases','test_cycles','test_cycle_cases')
  ) loop
    execute format('drop policy if exists %I on %I', r.policyname, r.tablename);
  end loop;
end $$;

create policy "tc_select"  on test_cases       for select to authenticated using (true);
create policy "tc_modify"  on test_cases       for all    to authenticated using (true) with check (true);
create policy "tcy_select" on test_cycles      for select to authenticated using (true);
create policy "tcy_modify" on test_cycles      for all    to authenticated using (true) with check (true);
create policy "tcc_select" on test_cycle_cases for select to authenticated using (true);
create policy "tcc_modify" on test_cycle_cases for all    to authenticated using (true) with check (true);

-- 4. INDEXES
create index if not exists idx_test_cases_issue_id    on test_cases(issue_id);
create index if not exists idx_test_cases_project_id  on test_cases(project_id);
create index if not exists idx_test_cycles_project_id on test_cycles(project_id);
create index if not exists idx_tcc_cycle_id           on test_cycle_cases(cycle_id);
create index if not exists idx_tcc_case_id            on test_cycle_cases(test_case_id);
