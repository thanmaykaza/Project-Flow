import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { Inbox } from 'lucide-react';
import { getMyIssues } from '../lib/api';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/StatusBadge';
import IssueFilters, { applyFilters, emptyFilters, type FilterState } from '../components/IssueFilters';
import AIStandup from '../components/AIStandup';

interface Issue {
  id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  created_at: string;
  updated_at: string;
  projects?: { name: string; key: string };
}

export default function MyIssues() {
  const { user } = useUser();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>(emptyFilters);

  useEffect(() => {
    if (!user) return;
    getMyIssues(user.id).then(({ data }) => {
      setIssues((data as any) || []);
      setLoading(false);
    });
  }, [user]);

  const filtered = useMemo(() => applyFilters(issues, filters), [issues, filters]);
  const active = issues.filter((i) => i.status !== 'done' && i.status !== 'closed');

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="animate-fade-in-up">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">My Issues</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          {active.length} active · {issues.length - active.length} closed
        </p>
      </div>

      {issues.length > 0 && (
        <div className="animate-fade-in-up stagger-1">
          <AIStandup issues={issues as any} />
        </div>
      )}

      {issues.length === 0 ? (
        <div className="glass-card p-12 text-center animate-fade-in-up stagger-1">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/10 to-cyan-500/10 flex items-center justify-center mx-auto mb-4 border border-[var(--border-subtle)]">
            <Inbox size={24} className="text-[var(--text-muted)]" />
          </div>
          <h2 className="text-base font-medium text-[var(--text-primary)]">All clear!</h2>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">No issues assigned to you. They'll appear here when assigned.</p>
        </div>
      ) : (
        <>
          <div className="animate-fade-in-up stagger-2">
            <IssueFilters state={filters} onChange={setFilters} />
          </div>
          <div className="glass-card animate-fade-in-up stagger-3">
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
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">{issue.title}</p>
                      <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                        {issue.projects?.key} · {new Date(issue.created_at).toLocaleDateString()}
                      </p>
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
        </>
      )}
    </div>
  );
}
