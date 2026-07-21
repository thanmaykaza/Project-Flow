import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Plus, LayoutGrid, List, Sparkles, TestTube2 } from 'lucide-react';
import { getProject, getIssues, updateIssue, createIssue } from '../lib/api';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/StatusBadge';
import KanbanBoard from '../components/KanbanBoard';
import IssueFilters, { applyFilters, emptyFilters, type FilterState } from '../components/IssueFilters';
import AIHealthBadge from '../components/AIHealthBadge';
import AIRetrospective from '../components/AIRetrospective';
import { useToast } from '../components/Toast';

interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  created_at: string;
}

interface Issue {
  id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  issue_number: number;
  created_at: string;
  updated_at: string;
  assignee_id?: string | null;
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const { success, error } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [showRetro, setShowRetro] = useState(false);

  // Inline new-issue
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCreating, setQuickCreating] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([getProject(id), getIssues(id)]).then(([projRes, issuesRes]) => {
      setProject(projRes.data);
      setIssues((issuesRes.data as any) || []);
      setLoading(false);
    });
  }, [id]);

  const filtered = useMemo(() => applyFilters(issues, filters), [issues, filters]);

  const moveIssue = async (issueId: string, newStatus: string) => {
    const before = issues;
    setIssues((prev) => prev.map((i) => (i.id === issueId ? { ...i, status: newStatus, updated_at: new Date().toISOString() } : i)));
    const { error: err } = await updateIssue(issueId, { status: newStatus });
    if (err) {
      setIssues(before);
      error('Could not move issue');
    } else {
      success(`Moved to ${newStatus.replace('_', ' ')}`);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !id || !quickTitle.trim()) return;
    setQuickCreating(true);
    const { data, error: err } = await createIssue({
      project_id: id,
      title: quickTitle.trim(),
      description: '',
      type: 'task',
      priority: 'medium',
      reporter_id: user.id,
    });
    if (err || !data) {
      error('Failed to create issue');
    } else {
      setIssues((prev) => [data as any, ...prev]);
      setQuickTitle('');
      success('Issue created');
    }
    setQuickCreating(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner spinner-lg" />
      </div>
    );
  }
  if (!project) {
    return <div className="text-center py-12 text-[var(--text-muted)]">Project not found</div>;
  }

  const doneIssues = issues.filter((i) => i.status === 'done' || i.status === 'closed');

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <Link
        to="/projects"
        className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors animate-fade-in-up"
      >
        <ArrowLeft size={14} /> All Projects
      </Link>

      {/* Project header */}
      <div className="glass-card p-5 animate-fade-in-up stagger-1">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/15 to-cyan-500/15 flex items-center justify-center border border-violet-500/20 flex-shrink-0">
              <span className="text-sm font-bold text-[var(--accent-primary)]">{project.key.slice(0, 2)}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-[var(--text-primary)]">{project.name}</h1>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">{project.key}</span>
              </div>
              {project.description && (
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed max-w-2xl">{project.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <AIHealthBadge issues={issues} size="md" showLabel />
            <Link
              to={`/projects/${id}/tests`}
              className="flex items-center gap-2 px-3 py-2 btn-ghost text-xs font-medium"
            >
              <TestTube2 size={13} /> Tests
            </Link>
            <Link
              to={`/projects/${id}/issues/new`}
              className="flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium"
            >
              <Plus size={14} /> New Issue
            </Link>
          </div>
        </div>
      </div>

      {/* View toggle + filters */}
      <div className="flex items-center justify-between gap-3 flex-wrap animate-fade-in-up stagger-2">
        <div className="segmented">
          <button onClick={() => setView('board')} className={view === 'board' ? 'seg-active' : ''}>
            <LayoutGrid size={12} /> Board
          </button>
          <button onClick={() => setView('list')} className={view === 'list' ? 'seg-active' : ''}>
            <List size={12} /> List
          </button>
        </div>
        {doneIssues.length > 0 && (
          <button
            onClick={() => setShowRetro((s) => !s)}
            className="flex items-center gap-2 chip"
          >
            <Sparkles size={11} /> {showRetro ? 'Hide retro' : 'AI retro'}
          </button>
        )}
      </div>

      {showRetro && (
        <div className="animate-fade-in-up">
          <AIRetrospective doneIssues={doneIssues} />
        </div>
      )}

      <div className="animate-fade-in-up stagger-2">
        <IssueFilters state={filters} onChange={setFilters} />
      </div>

      {/* Quick add */}
      <form onSubmit={handleQuickAdd} className="flex items-center gap-2 animate-fade-in-up stagger-3">
        <input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Type a title and press Enter to add a quick task…"
          className="flex-1 glow-input px-4 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={!quickTitle.trim() || quickCreating}
          className="btn-vibrant px-3.5 py-2 text-xs font-medium disabled:opacity-40"
        >
          <Plus size={12} className="inline mr-1" />
          {quickCreating ? 'Adding…' : 'Add'}
        </button>
      </form>

      {/* Body */}
      {issues.length === 0 ? (
        <div className="glass-card p-10 text-center animate-fade-in-up stagger-3">
          <p className="text-xs text-[var(--text-muted)] mb-3">No issues in this project yet.</p>
          <Link
            to={`/projects/${id}/issues/new`}
            className="inline-flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium"
          >
            <Plus size={12} /> Create First Issue
          </Link>
        </div>
      ) : view === 'board' ? (
        <div className="animate-fade-in-up stagger-3 scroll-x">
          <div className="min-w-[900px]">
            <KanbanBoard issues={filtered} projectKey={project.key} onMove={moveIssue} />
          </div>
        </div>
      ) : (
        <div className="glass-card animate-fade-in-up stagger-3">
          <div className="p-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h2 className="font-semibold text-[var(--text-primary)] text-sm">Issues ({filtered.length}/{issues.length})</h2>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {filtered.length === 0 ? (
              <p className="p-6 text-xs text-[var(--text-muted)] text-center">No issues match these filters.</p>
            ) : (
              filtered.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="flex items-center justify-between p-3.5 hover:bg-white/[0.02] transition-all duration-200"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">
                      {project.key}-{issue.issue_number}
                    </span>
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{issue.title}</p>
                  </div>
                  <div className="flex gap-1.5 ml-4 flex-shrink-0">
                    <TypeBadge value={issue.type} />
                    <PriorityBadge value={issue.priority} />
                    <StatusBadge value={issue.status} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
