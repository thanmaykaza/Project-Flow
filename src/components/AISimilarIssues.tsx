import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Wand2 } from 'lucide-react';
import { aiSimilarIssues, getAllIssues } from '../lib/api';

interface Props {
  current: { id: string; title: string; description: string };
}

export default function AISimilarIssues({ current }: Props) {
  const [matches, setMatches] = useState<Array<{ id: string; reason: string; title?: string; projectKey?: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [ran, setRan] = useState(false);

  const run = async () => {
    setLoading(true);
    const { data } = await getAllIssues();
    const result = await aiSimilarIssues(current, data as any);
    const enriched = result
      .map((m) => {
        const issue = (data as any).find((i: any) => i.id === m.id);
        return { ...m, title: issue?.title, projectKey: issue?.projects?.key };
      })
      .filter((m) => m.title);
    setMatches(enriched);
    setRan(true);
    setLoading(false);
  };

  // Auto-run once on mount
  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  if (!ran && !loading) return null;

  return (
    <div className="glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Layers size={13} className="text-[var(--accent-primary)]" />
          <p className="text-xs font-semibold text-[var(--text-primary)]">Similar issues</p>
        </div>
        <button
          onClick={run}
          disabled={loading}
          className="text-[10px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition flex items-center gap-1"
        >
          <Wand2 size={10} className={loading ? 'animate-pulse' : ''} /> {loading ? 'scanning…' : 'rescan'}
        </button>
      </div>

      {loading && !matches.length ? (
        <div className="space-y-2">
          <div className="skel h-4 w-10/12" />
          <div className="skel h-4 w-9/12" />
        </div>
      ) : matches.length === 0 ? (
        <p className="text-[11px] text-[var(--text-muted)]">No related issues found.</p>
      ) : (
        <ul className="space-y-1.5">
          {matches.map((m) => (
            <li key={m.id}>
              <Link
                to={`/issues/${m.id}`}
                className="block px-2 py-1.5 rounded-lg hover:bg-white/[0.04] transition"
              >
                <div className="flex items-center gap-2">
                  {m.projectKey && <span className="text-[9px] font-mono text-[var(--text-muted)]">{m.projectKey}</span>}
                  <p className="text-xs text-[var(--text-primary)] truncate flex-1">{m.title}</p>
                </div>
                <p className="text-[10px] text-[var(--text-muted)] mt-0.5 italic">{m.reason}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
