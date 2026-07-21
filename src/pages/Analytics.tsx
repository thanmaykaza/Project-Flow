import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, AlertTriangle, Layers, Activity, ArrowUpRight, FolderKanban } from 'lucide-react';
import { getProjects, getAllIssues } from '../lib/api';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/StatusBadge';
import AIHealthBadge from '../components/AIHealthBadge';

interface Project { id: string; name: string; key: string; description: string }
interface Issue {
  id: string;
  project_id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  issue_number: number;
  created_at: string;
  updated_at: string;
  projects?: { name: string; key: string };
}

const STATUS_COLORS: Record<string, string> = {
  open: '#22d3ee',
  in_progress: '#fbbf24',
  review: '#f472b6',
  done: '#34d399',
  closed: '#64748b',
};

const PRIORITY_RANK: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export default function Analytics() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showOnlyOpen, setShowOnlyOpen] = useState(true);

  useEffect(() => {
    Promise.all([getProjects(), getAllIssues()]).then(([p, i]) => {
      setProjects(p.data || []);
      setIssues((i.data as any) || []);
      setLoading(false);
    });
  }, []);

  const issuesByProject = useMemo(() => {
    const m: Record<string, Issue[]> = {};
    for (const i of issues) {
      if (!m[i.project_id]) m[i.project_id] = [];
      m[i.project_id].push(i);
    }
    return m;
  }, [issues]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => !q || p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q));
  }, [projects, search]);

  // Workspace-level KPIs
  const workspace = useMemo(() => {
    const open = issues.filter((i) => i.status !== 'done' && i.status !== 'closed');
    const critical = open.filter((i) => i.priority === 'critical').length;
    const high = open.filter((i) => i.priority === 'high').length;
    const stale = issues.filter((i) => {
      if (i.status === 'done' || i.status === 'closed') return false;
      return Date.now() - new Date(i.updated_at).getTime() > 7 * 24 * 3600 * 1000;
    }).length;
    const inProgress = open.filter((i) => i.status === 'in_progress').length;
    const review = open.filter((i) => i.status === 'review').length;
    const bugs = open.filter((i) => i.type === 'bug').length;
    return {
      total: issues.length,
      open: open.length,
      critical,
      high,
      stale,
      inProgress,
      review,
      bugs,
    };
  }, [issues]);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="spinner spinner-lg" /></div>;
  }

  const kpis = [
    { label: 'Open issues', value: workspace.open, color: 'var(--accent-cyan)', icon: Activity },
    { label: 'Critical', value: workspace.critical, color: 'var(--accent-rose)', icon: AlertTriangle },
    { label: 'In Progress', value: workspace.inProgress, color: 'var(--accent-gold)', icon: Layers },
    { label: 'Stale 7d+', value: workspace.stale, color: 'var(--accent-amber)', icon: AlertTriangle },
    { label: 'Open Bugs', value: workspace.bugs, color: 'var(--accent-pink)', icon: BarChart3 },
    { label: 'High pri', value: workspace.high, color: 'var(--accent-violet)', icon: BarChart3 },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-[0.2em]">
            <BarChart3 size={11} />
            Executive Analytics
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] leading-tight">
            <span className="gradient-text-gold">Workspace</span> at a glance
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5">
            All open work across {projects.length} project{projects.length === 1 ? '' : 's'} · {workspace.total} issues total
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter projects…"
            className="glow-input px-3 py-2 text-xs w-48"
          />
          <div className="segmented">
            <button onClick={() => setShowOnlyOpen(true)} className={showOnlyOpen ? 'seg-active' : ''}>Open only</button>
            <button onClick={() => setShowOnlyOpen(false)} className={!showOnlyOpen ? 'seg-active' : ''}>All</button>
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {kpis.map((k, i) => (
          <div key={k.label} className={`glass-card p-3 animate-fade-in-up stagger-${Math.min(i + 1, 5)}`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: `${k.color}18`, border: `1px solid ${k.color}30` }}>
                <k.icon size={14} style={{ color: k.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] text-[var(--text-muted)] uppercase tracking-wider">{k.label}</p>
                <p className="text-base font-bold leading-tight tabular-nums" style={{ color: k.color }}>{k.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Projects breakdown */}
      <div className="space-y-3">
        {filteredProjects.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <FolderKanban size={28} className="mx-auto text-[var(--text-muted)] mb-3" />
            <p className="text-sm text-[var(--text-muted)]">No projects {search ? 'match your filter' : 'yet'}.</p>
          </div>
        ) : (
          filteredProjects.map((proj, i) => {
            const projIssues = issuesByProject[proj.id] || [];
            const visible = showOnlyOpen
              ? projIssues.filter((iss) => iss.status !== 'done' && iss.status !== 'closed')
              : projIssues;
            const counts = {
              open: projIssues.filter((iss) => iss.status === 'open').length,
              in_progress: projIssues.filter((iss) => iss.status === 'in_progress').length,
              review: projIssues.filter((iss) => iss.status === 'review').length,
              done: projIssues.filter((iss) => iss.status === 'done').length,
              closed: projIssues.filter((iss) => iss.status === 'closed').length,
            };
            const sorted = [...visible].sort((a, b) => {
              const p = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
              if (p !== 0) return p;
              return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
            });
            const total = projIssues.length || 1;

            return (
              <div key={proj.id} className={`glass-card p-4 animate-fade-in-up stagger-${Math.min(i + 1, 5)}`}>
                {/* Project row header */}
                <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500/15 to-cyan-500/15 flex items-center justify-center border border-violet-500/20 flex-shrink-0">
                      <span className="text-[10px] font-bold text-[var(--accent-primary)]">{proj.key.slice(0, 2)}</span>
                    </div>
                    <div className="min-w-0">
                      <Link to={`/projects/${proj.id}`} className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition truncate flex items-center gap-1.5">
                        {proj.name}
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">{proj.key}</span>
                        <ArrowUpRight size={11} className="text-[var(--text-muted)]" />
                      </Link>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {projIssues.length} total · {counts.open + counts.in_progress + counts.review} active · {counts.done + counts.closed} closed
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {projIssues.length > 0 && <AIHealthBadge issues={projIssues as any} size="sm" showLabel />}
                  </div>
                </div>

                {/* Status bar */}
                {projIssues.length > 0 && (
                  <div className="flex h-1.5 w-full rounded-full overflow-hidden bg-[var(--bg-elevated)] mb-3">
                    {(['open', 'in_progress', 'review', 'done', 'closed'] as const).map((k) => {
                      const v = counts[k];
                      if (!v) return null;
                      return (
                        <div
                          key={k}
                          style={{ width: `${(v / total) * 100}%`, background: STATUS_COLORS[k] }}
                          title={`${k.replace('_', ' ')}: ${v}`}
                        />
                      );
                    })}
                  </div>
                )}

                {/* Issue rows */}
                {sorted.length === 0 ? (
                  <p className="text-[11px] text-[var(--text-muted)] py-2">
                    {showOnlyOpen ? 'No open issues — clear sailing.' : 'No issues yet.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {sorted.slice(0, 8).map((iss) => (
                      <Link
                        key={iss.id}
                        to={`/issues/${iss.id}`}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-white/[0.03] transition group"
                      >
                        <span className="text-[9px] font-mono text-[var(--text-muted)] flex-shrink-0">{proj.key}-{iss.issue_number}</span>
                        <span className="text-[11px] text-[var(--text-primary)] truncate flex-1">{iss.title}</span>
                        <div className="flex gap-1 flex-shrink-0">
                          <TypeBadge value={iss.type} />
                          <PriorityBadge value={iss.priority} />
                          <StatusBadge value={iss.status} />
                        </div>
                      </Link>
                    ))}
                    {sorted.length > 8 && (
                      <Link
                        to={`/projects/${proj.id}`}
                        className="text-[10px] text-[var(--accent-primary)] hover:underline flex items-center gap-1 px-2.5 py-1.5 col-span-full"
                      >
                        + {sorted.length - 8} more in {proj.name} <ArrowUpRight size={10} />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
