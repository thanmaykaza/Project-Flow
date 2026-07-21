-- ============================================================
-- ProjectFlow Database Schema
-- Run this in your Supabase SQL Editor (supabase.com → project → SQL Editor)
-- ============================================================

-- 1. PROJECTS TABLE
create table if not exists projects (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  key text not null unique,
  description text default '',
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. ISSUES TABLE
create table if not exists issues (
  id uuid default gen_random_uuid() primary key,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  description text default '',
  type text not null default 'task' check (type in ('bug', 'task', 'feature')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'review', 'done', 'closed')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  assignee_id uuid references auth.users(id) on delete set null,
  issue_number int not null default 1,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. COMMENTS TABLE
create table if not exists comments (
  id uuid default gen_random_uuid() primary key,
  issue_id uuid not null references issues(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null,
  created_at timestamptz default now()
);

-- 4. ROW LEVEL SECURITY (RLS)
-- Enable RLS on all tables
alter table projects enable row level security;
alter table issues enable row level security;
alter table comments enable row level security;

-- Projects: authenticated users can do everything
create policy "Authenticated users can view projects"
  on projects for select to authenticated using (true);

create policy "Authenticated users can create projects"
  on projects for insert to authenticated with check (true);

create policy "Owners can update their projects"
  on projects for update to authenticated using (owner_id = auth.uid());

create policy "Owners can delete their projects"
  on projects for delete to authenticated using (owner_id = auth.uid());

-- Issues: authenticated users can do everything
create policy "Authenticated users can view issues"
  on issues for select to authenticated using (true);

create policy "Authenticated users can create issues"
  on issues for insert to authenticated with check (true);

create policy "Authenticated users can update issues"
  on issues for update to authenticated using (true);

create policy "Reporters can delete their issues"
  on issues for delete to authenticated using (reporter_id = auth.uid());

-- Comments: authenticated users can do everything
create policy "Authenticated users can view comments"
  on comments for select to authenticated using (true);

create policy "Authenticated users can create comments"
  on comments for insert to authenticated with check (true);

create policy "Users can delete their own comments"
  on comments for delete to authenticated using (user_id = auth.uid());

-- 5. INDEXES for performance
create index if not exists idx_issues_project_id on issues(project_id);
create index if not exists idx_issues_assignee_id on issues(assignee_id);
create index if not exists idx_issues_status on issues(status);
create index if not exists idx_comments_issue_id on comments(issue_id);
