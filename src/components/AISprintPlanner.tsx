import { useEffect, useState } from 'react';
import { Sparkles, RefreshCw, Target } from 'lucide-react';
import { aiSprintPlan } from '../lib/api';

interface Props {
  open: Array<{ title: string; type: string; priority: string; status: string }>;
}

export default function AISprintPlanner({ open }: Props) {
  const [picks, setPicks] = useState<Array<{ title: string; reason: string }>>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const result = await aiSprintPlan(open);
    setPicks(result);
    setLoading(false);
  };

  useEffect(() => {
    if (open.length) load();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open.length]);

  return (
    <div className="ai-surface p-4">
      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand)' }}>
            <Target size={13} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Suggested Focus</p>
            <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">AI sprint plan</p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading || !open.length}
          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-white/5 transition disabled:opacity-30"
          title="Regenerate"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && !picks.length ? (
        <div className="space-y-2 relative">
          <div className="skel h-7" />
          <div className="skel h-7 w-11/12" />
          <div className="skel h-7 w-10/12" />
        </div>
      ) : picks.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] relative">
          {open.length ? 'No picks right now.' : 'Nothing open to plan yet — create some issues first.'}
        </p>
      ) : (
        <ul className="space-y-2 relative">
          {picks.map((p, i) => (
            <li key={i} className="text-xs leading-relaxed">
              <p className="text-[var(--text-primary)] font-medium flex items-start gap-2">
                <Sparkles size={11} className="text-[var(--accent-primary)] mt-0.5 flex-shrink-0" />
                <span>{p.title}</span>
              </p>
              <p className="text-[var(--text-secondary)] ml-5 mt-0.5">{p.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
