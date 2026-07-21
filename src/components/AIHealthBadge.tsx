import { useEffect, useState } from 'react';
import { aiHealthScore } from '../lib/api';

interface Props {
  issues: Array<{ status: string; priority: string; created_at: string; updated_at: string }>;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export default function AIHealthBadge({ issues, size = 'md', showLabel = false }: Props) {
  const [data, setData] = useState<{ score: number; label: 'healthy' | 'watch' | 'at-risk'; signal: string } | null>(null);

  useEffect(() => {
    aiHealthScore(issues).then(setData);
  }, [issues]);

  if (!data) return <div className="health-ring" style={{ ['--p' as any]: 0 }}><span>·</span></div>;

  const color =
    data.label === 'healthy' ? 'var(--accent-emerald)'
    : data.label === 'watch' ? 'var(--accent-amber)'
    : 'var(--accent-rose)';

  const ring = (
    <div
      className="health-ring"
      style={{ ['--p' as any]: data.score, ['--c' as any]: color, width: size === 'sm' ? 28 : 36, height: size === 'sm' ? 28 : 36 }}
      title={`${data.score} / 100 — ${data.signal}`}
    >
      <span style={{ fontSize: size === 'sm' ? 9 : 11 }}>{data.score}</span>
    </div>
  );

  if (!showLabel) return ring;

  return (
    <div className="flex items-center gap-2.5">
      {ring}
      <div>
        <p className="text-xs font-semibold capitalize" style={{ color }}>{data.label.replace('-', ' ')}</p>
        <p className="text-[10px] text-[var(--text-muted)]">{data.signal}</p>
      </div>
    </div>
  );
}
