import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderOpen, ArrowRight, Search } from 'lucide-react';
import { getProjects, getAllIssues } from '../lib/api';
import AIHealthBadge from '../components/AIHealthBadge';

interface Project {
  id: string;
  name: string;
  key: string;
  description: string;
  created_at: string;
}

interface Issue {
  id: string;
  project_id: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
}

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'recent' | 'name' | 'count'>('recent');

  useEffect(() => {
    Promise.all([getProjects(), getAllIssues()]).then(([p, i]) => {
      setProjects(p.data || []);
      setIssues((i.data as any) || []);
      setLoading(false);
    });
  }, []);

  const issuesByProject = useMemo(() => {
    const map: Record<string, Issue[]> = {};
    for (const i of issues) {
      if (!map[i.project_id]) map[i.project_id] = [];
      map[i.project_id].push(i);
    }
    return map;
  }, [issues]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = projects;
    if (q) list = list.filter((p) => p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q));
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'count')
      list = [...list].sort((a, b) => (issuesByProject[b.id]?.length || 0) - (issuesByProject[a.id]?.length || 0));
    return list;
  }, [projects, query, sort, issuesByProject]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-end justify-between gap-4 flex-wrap animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Projects</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">{projects.length} project{projects.length === 1 ? '' : 's'} · {issues.length} issues across the workspace</p>
        </div>
        <Link to="/projects/new" className="flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium">
          <Plus size={14} /> New Project
        </Link>
      </div>

      {/* Search + sort */}
      {projects.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap animate-fade-in-up stagger-1">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter projects…"
              className="w-full glow-input pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="segmented">
            <button onClick={() => setSort('recent')} className={sort === 'recent' ? 'seg-active' : ''}>Recent</button>
            <button onClick={() => setSort('name')} className={sort === 'name' ? 'seg-active' : ''}>A–Z</button>
            <button onClick={() => setSort('count')} className={sort === 'count' ? 'seg-active' : ''}>Active</button>
          </div>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="glass-card p-12 text-center animate-fade-in-up stagger-1">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/10 to-cyan-500/10 flex items-center justify-center mx-auto mb-4 border border-[var(--border-subtle)]">
            <FolderOpen size={24} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-base font-medium text-[var(--text-primary)]">No projects yet</h2>
          <p className="mt-1.5 text-xs text-[var(--text-muted)] mb-4">Create your first project to start tracking issues.</p>
          <Link to="/projects/new" className="inline-flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium">
            <Plus size={14} /> Create Project
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((project, i) => {
            const projectIssues = issuesByProject[project.id] || [];
            const open = projectIssues.filter((p) => p.status !== 'done' && p.status !== 'closed').length;
            return (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                className={`glass-card glass-card-interactive p-4 block animate-fade-in-up stagger-${Math.min(i + 1, 5)}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500/15 to-cyan-500/15 flex items-center justify-center border border-violet-500/20">
                    <span className="text-[10px] font-bold text-[var(--accent-primary)]">{project.key.slice(0, 2)}</span>
                  </div>
                  {projectIssues.length > 0 ? (
                    <AIHealthBadge issues={projectIssues as any} size="sm" />
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">{project.key}</span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1 truncate">{project.name}</h3>
                {project.description && (
                  <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mb-3 leading-relaxed">{project.description}</p>
                )}
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                  <span>{projectIssues.length} issue{projectIssues.length === 1 ? '' : 's'} · {open} open</span>
                  <span className="text-[var(--accent-primary)] flex items-center gap-1">
                    Open <ArrowRight size={10} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
