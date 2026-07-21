interface Props {
  issues: Array<{ status: string }>;
}

const STATUS_COLORS: Record<string, string> = {
  open: '#22d3ee',
  in_progress: '#fbbf24',
  review: '#f472b6',
  done: '#34d399',
  closed: '#64748b',
};

const ORDER = ['open', 'in_progress', 'review', 'done', 'closed'];
const LABELS: Record<string, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  review: 'Review',
  done: 'Done',
  closed: 'Closed',
};

export default function StatusDistribution({ issues }: Props) {
  const counts: Record<string, number> = {};
  for (const i of issues) counts[i.status] = (counts[i.status] || 0) + 1;
  const total = issues.length || 1;

  return (
    <div className="glass-card p-4 animate-fade-in-up stagger-3">
      <div className="flex items-center justify-between mb-3">
        <h2 className="font-semibold text-[var(--text-primary)] text-sm">Status Breakdown</h2>
        <span className="text-xs text-[var(--text-muted)]">{issues.length} recent</span>
      </div>

      <div className="flex h-2 w-full rounded-full overflow-hidden bg-[var(--bg-elevated)]">
        {ORDER.map((key) => {
          const count = counts[key] || 0;
          const pct = (count / total) * 100;
          if (pct === 0) return null;
          return (
            <div
              key={key}
              style={{ width: `${pct}%`, background: STATUS_COLORS[key] }}
              className="transition-all duration-500"
              title={`${LABELS[key]}: ${count}`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-1.5 mt-3">
        {ORDER.map((key) => {
          const count = counts[key] || 0;
          return (
            <div key={key} className="flex items-center gap-2 text-xs">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: STATUS_COLORS[key] }} />
              <span className="text-[var(--text-secondary)] flex-1 truncate">{LABELS[key]}</span>
              <span className="text-[var(--text-primary)] font-semibold tabular-nums">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
