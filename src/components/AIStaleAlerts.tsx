import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';

interface StaleIssue {
  id: string;
  title: string;
  daysStale: number;
  priority: string;
  projectKey?: string;
}

export default function AIStaleAlerts({ items }: { items: StaleIssue[] }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'rgba(251,113,133,0.14)', border: '1px solid rgba(251,113,133,0.3)' }}>
          <AlertTriangle size={13} className="text-rose-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--text-primary)]">Stale &amp; risky</p>
          <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">no movement 5+ days</p>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] py-2">Everything looks fresh — nice work.</p>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] -mx-4">
          {items.map((it) => (
            <Link
              key={it.id}
              to={`/issues/${it.id}`}
              className="flex items-center justify-between gap-2 px-4 py-2.5 hover:bg-white/[0.03] transition group"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {it.projectKey && (
                    <span className="text-[9px] font-mono text-[var(--text-muted)]">{it.projectKey}</span>
                  )}
                  <p className="text-xs text-[var(--text-primary)] truncate">{it.title}</p>
                </div>
              </div>
              <span
                className="text-[10px] font-mono px-1.5 py-0.5 rounded-md flex-shrink-0"
                style={{
                  background: it.daysStale > 14 ? 'rgba(251,113,133,0.18)' : 'rgba(251,191,36,0.15)',
                  color: it.daysStale > 14 ? '#fda4af' : '#fcd34d',
                }}
              >
                {it.daysStale}d
              </span>
              <ArrowRight size={11} className="text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] transition" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
