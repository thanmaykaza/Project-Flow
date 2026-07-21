import { useEffect, useState } from 'react';
import { Gauge } from 'lucide-react';
import { aiEffortEstimate } from '../lib/api';

interface Props {
  issue: { title: string; description: string; type: string };
}

const COLORS: Record<string, string> = {
  XS: 'var(--accent-emerald)',
  S: 'var(--accent-cyan)',
  M: 'var(--accent-blue)',
  L: 'var(--accent-amber)',
  XL: 'var(--accent-rose)',
};

export default function AIEffortBadge({ issue }: Props) {
  const [data, setData] = useState<{ size: string; hours: string; rationale: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    const result = await aiEffortEstimate(issue);
    setData(result);
    setLoading(false);
  };

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issue.title, issue.description]);

  if (loading && !data) {
    return (
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Gauge size={11} className="animate-pulse" />
        <span>estimating…</span>
      </div>
    );
  }
  if (!data) return null;

  const color = COLORS[data.size] || 'var(--accent-primary)';

  return (
    <div className="space-y-1.5" title={data.rationale}>
      <div className="flex items-center gap-2">
        <Gauge size={11} className="text-[var(--text-muted)]" />
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-md"
          style={{ background: `${color}22`, color, border: `1px solid ${color}40` }}
        >
          {data.size}
        </span>
        <span className="text-xs text-[var(--text-secondary)]">{data.hours}</span>
      </div>
      <p className="text-[10px] text-[var(--text-muted)] leading-snug">{data.rationale}</p>
    </div>
  );
}
