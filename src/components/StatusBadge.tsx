const statusConfig: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  open: { bg: 'bg-cyan-500/10', text: 'text-cyan-300', border: 'border-cyan-500/25', dot: 'bg-cyan-400' },
  in_progress: { bg: 'bg-amber-500/10', text: 'text-amber-300', border: 'border-amber-500/25', dot: 'bg-amber-400' },
  review: { bg: 'bg-fuchsia-500/10', text: 'text-fuchsia-300', border: 'border-fuchsia-500/25', dot: 'bg-fuchsia-400' },
  done: { bg: 'bg-emerald-500/10', text: 'text-emerald-300', border: 'border-emerald-500/25', dot: 'bg-emerald-400' },
  closed: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/25', dot: 'bg-slate-500' },
};

const priorityConfig: Record<string, { bg: string; text: string; border: string; icon: string }> = {
  low: { bg: 'bg-slate-500/10', text: 'text-slate-400', border: 'border-slate-500/25', icon: '↓' },
  medium: { bg: 'bg-blue-500/10', text: 'text-blue-300', border: 'border-blue-500/25', icon: '→' },
  high: { bg: 'bg-amber-500/10', text: 'text-amber-300', border: 'border-amber-500/25', icon: '↑' },
  critical: { bg: 'bg-rose-500/10', text: 'text-rose-300', border: 'border-rose-500/25', icon: '⚡' },
};

const typeConfig: Record<string, { bg: string; text: string; border: string; icon: string }> = {
  bug: { bg: 'bg-rose-500/10', text: 'text-rose-300', border: 'border-rose-500/25', icon: '●' },
  task: { bg: 'bg-violet-500/10', text: 'text-violet-300', border: 'border-violet-500/25', icon: '◆' },
  feature: { bg: 'bg-lime-500/10', text: 'text-lime-300', border: 'border-lime-500/25', icon: '★' },
};

function formatLabel(value: string) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

export function StatusBadge({ value }: { value: string }) {
  const config = statusConfig[value] || statusConfig.closed;
  return (
    <span className={`badge ${config.bg} ${config.text} border ${config.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {formatLabel(value)}
    </span>
  );
}

export function PriorityBadge({ value }: { value: string }) {
  const config = priorityConfig[value] || priorityConfig.medium;
  return (
    <span className={`badge ${config.bg} ${config.text} border ${config.border}`}>
      <span className="text-[10px]">{config.icon}</span>
      {formatLabel(value)}
    </span>
  );
}

export function TypeBadge({ value }: { value: string }) {
  const config = typeConfig[value] || typeConfig.task;
  return (
    <span className={`badge ${config.bg} ${config.text} border ${config.border}`}>
      <span className="text-[9px]">{config.icon}</span>
      {formatLabel(value)}
    </span>
  );
}
