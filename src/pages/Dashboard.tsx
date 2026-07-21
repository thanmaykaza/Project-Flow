import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { Plus, ArrowRight, Zap, FolderOpen, AlertCircle, Activity, CheckCircle2 } from 'lucide-react';
import { getDashboardStats, getRecentIssues, getMyIssues, getAllIssues, aiStaleIssues } from '../lib/api';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/StatusBadge';
import AIBriefing from '../components/AIBriefing';
import StatusDistribution from '../components/StatusDistribution';
import AISprintPlanner from '../components/AISprintPlanner';
import AIStaleAlerts from '../components/AIStaleAlerts';
import AIHealthBadge from '../components/AIHealthBadge';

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

export default function Dashboard() {
  const { user } = useUser();
  const [stats, setStats] = useState({ totalProjects: 0, openIssues: 0, myIssues: 0, doneIssues: 0 });
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [myIssues, setMyIssues] = useState<Issue[]>([]);
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [stale, setStale] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const [statsRes, recentRes, myRes, allRes] = await Promise.all([
        getDashboardStats(user!.id),
        getRecentIssues(20),
        getMyIssues(user!.id),
        getAllIssues(),
      ]);
      setStats(statsRes);
      setRecentIssues(recentRes.data || []);
      setMyIssues((myRes.data || []).slice(0, 6));
      setAllIssues(allRes.data || []);
      setStale(await aiStaleIssues((allRes.data || []) as any));
      setLoading(false);
    }
    load();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  const openIssues = allIssues.filter((i) => i.status !== 'done' && i.status !== 'closed');

  const statCards = [
    { label: 'Projects', value: stats.totalProjects, icon: FolderOpen, color: 'var(--accent-cyan)' },
    { label: 'Open', value: stats.openIssues, icon: AlertCircle, color: 'var(--accent-gold)' },
    { label: 'Mine', value: stats.myIssues, icon: Zap, color: 'var(--accent-pink)' },
    { label: 'Done', value: stats.doneIssues, icon: CheckCircle2, color: 'var(--accent-emerald)' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-4 animate-fade-in-up">
        <div>
          <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mb-1.5 uppercase tracking-[0.2em]">
            <Activity size={11} />
            Dashboard
          </div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] leading-tight">
            Welcome back{user?.profile?.name ? ', ' : ''}
            {user?.profile?.name && <span className="gradient-text-gold">{user.profile.name}</span>}
            {!user?.profile?.name && '!'}
          </h1>
          <div className="flex items-center gap-3 mt-2 text-xs text-[var(--text-secondary)]">
            <span>Workspace at a glance</span>
            <span className="w-1 h-1 rounded-full bg-[var(--text-muted)]" />
            <AIHealthBadge issues={allIssues} size="sm" showLabel />
          </div>
        </div>
        <Link to="/projects/new" className="flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium">
          <Plus size={14} /> New Project
        </Link>
      </div>

      {/* Stat cards row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((stat, i) => (
          <div
            key={stat.label}
            className={`glass-card glass-card-interactive p-3.5 animate-fade-in-up stagger-${i + 1}`}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${stat.color}18`, border: `1px solid ${stat.color}30` }}
              >
                <stat.icon size={16} style={{ color: stat.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-medium">{stat.label}</p>
                <p className="text-xl font-bold leading-tight tabular-nums" style={{ color: stat.color }}>{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bento row 1: Briefing + Sprint planner */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3 animate-fade-in-up stagger-2">
          <AIBriefing
            projects={stats.totalProjects}
            openIssues={stats.openIssues}
            myIssues={stats.myIssues}
            recent={recentIssues}
          />
        </div>
        <div className="lg:col-span-2 animate-fade-in-up stagger-3">
          <AISprintPlanner open={openIssues} />
        </div>
      </div>

      {/* Bento row 2: Stale + Distribution + Recent */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="animate-fade-in-up stagger-3">
          <AIStaleAlerts items={stale} />
        </div>

        <div className="animate-fade-in-up stagger-4">
          <StatusDistribution issues={recentIssues} />
        </div>

        {/* Recent Issues */}
        <div className="glass-card animate-fade-in-up stagger-5">
          <div className="flex items-center justify-between p-3.5 border-b border-[var(--border-subtle)]">
            <h2 className="font-semibold text-[var(--text-primary)] text-sm">Recent Activity</h2>
            <Link to="/projects" className="text-[11px] text-[var(--accent-primary)] hover:opacity-80 flex items-center gap-1 transition">
              View all <ArrowRight size={11} />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border-subtle)]">
            {recentIssues.slice(0, 5).length === 0 ? (
              <p className="p-5 text-xs text-[var(--text-muted)] text-center">No issues yet.</p>
            ) : (
              recentIssues.slice(0, 5).map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="block px-3.5 py-2.5 hover:bg-white/[0.02] transition-all duration-200"
                >
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{issue.title}</p>
                  <div className="flex items-center justify-between mt-1.5 gap-2">
                    <p className="text-[10px] text-[var(--text-muted)]">{issue.projects?.key} · {new Date(issue.created_at).toLocaleDateString()}</p>
                    <div className="flex gap-1">
                      <TypeBadge value={issue.type} />
                      <StatusBadge value={issue.status} />
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Bento row 3: My issues full-width */}
      <div className="glass-card animate-fade-in-up stagger-5">
        <div className="flex items-center justify-between p-3.5 border-b border-[var(--border-subtle)]">
          <h2 className="font-semibold text-[var(--text-primary)] text-sm">Assigned to Me</h2>
          <Link to="/my-issues" className="text-[11px] text-[var(--accent-primary)] hover:opacity-80 flex items-center gap-1 transition">
            View all <ArrowRight size={11} />
          </Link>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {myIssues.length === 0 ? (
            <p className="p-5 text-xs text-[var(--text-muted)] text-center">Nothing assigned.</p>
          ) : (
            myIssues.map((issue) => (
              <Link
                key={issue.id}
                to={`/issues/${issue.id}`}
                className="flex items-center justify-between px-3.5 py-2.5 hover:bg-white/[0.02] transition-all duration-200 gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{issue.title}</p>
                  <p className="text-[10px] text-[var(--text-muted)] mt-0.5">{issue.projects?.key} · {new Date(issue.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <PriorityBadge value={issue.priority} />
                  <StatusBadge value={issue.status} />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
