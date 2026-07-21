import { useState } from 'react';
import { GitBranch, Check, X as XIcon, Wand2 } from 'lucide-react';
import { aiDecomposeIssue, createIssue } from '../lib/api';
import { useToast } from './Toast';

type Sub = { title: string; type: 'bug' | 'task' | 'feature'; priority: 'low' | 'medium' | 'high' | 'critical' };

interface Props {
  issue: { id: string; title: string; description: string; type: string; project_id: string };
  reporterId: string;
  onCreated: () => void;
}

export default function AISubtasks({ issue, reporterId, onCreated }: Props) {
  const [subs, setSubs] = useState<Sub[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const { success, error } = useToast();

  const generate = async () => {
    setLoading(true);
    const result = await aiDecomposeIssue(issue);
    if (result.length) {
      setSubs(result);
      setSelected(new Set(result.map((_, i) => i)));
    } else {
      error("Couldn't decompose this issue.");
    }
    setLoading(false);
  };

  const toggle = (i: number) => {
    const next = new Set(selected);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setSelected(next);
  };

  const createAll = async () => {
    if (!selected.size) return;
    setCreating(true);
    const picked = subs.filter((_, i) => selected.has(i));
    const results = await Promise.all(
      picked.map((s) =>
        createIssue({
          project_id: issue.project_id,
          title: `${issue.title} → ${s.title}`,
          description: `Subtask of: ${issue.title}`,
          type: s.type,
          priority: s.priority,
          reporter_id: reporterId,
        })
      )
    );
    const failed = results.filter((r) => r.error).length;
    if (failed) error(`${failed} subtask${failed > 1 ? 's' : ''} failed`);
    success(`Created ${results.length - failed} subtask${results.length - failed === 1 ? '' : 's'}`);
    setSubs([]);
    setSelected(new Set());
    setCreating(false);
    onCreated();
  };

  if (!subs.length) {
    return (
      <button
        onClick={generate}
        disabled={loading}
        className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 transition disabled:opacity-50"
      >
        <GitBranch size={12} className={loading ? 'animate-pulse' : ''} />
        {loading ? 'Splitting…' : 'AI Subtasks'}
      </button>
    );
  }

  return (
    <div className="ai-surface p-4">
      <div className="relative flex items-center gap-2 mb-3">
        <GitBranch size={12} className="text-[var(--accent-primary)]" />
        <p className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider">Suggested subtasks</p>
        <span className="text-[10px] text-[var(--text-muted)] ml-auto">{selected.size}/{subs.length} selected</span>
      </div>
      <ul className="relative space-y-1.5 mb-4">
        {subs.map((s, i) => (
          <li
            key={i}
            onClick={() => toggle(i)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition border ${
              selected.has(i) ? 'bg-violet-500/10 border-violet-500/30' : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
            }`}
          >
            <span className={`w-3.5 h-3.5 rounded border flex items-center justify-center flex-shrink-0 ${selected.has(i) ? 'bg-violet-500 border-violet-500' : 'border-[var(--text-muted)]'}`}>
              {selected.has(i) && <Check size={9} className="text-white" />}
            </span>
            <span className="text-xs text-[var(--text-primary)] flex-1 truncate">{s.title}</span>
            <span className="text-[10px] text-[var(--text-muted)] capitalize">{s.type}</span>
            <span className="text-[10px] text-[var(--text-muted)]">·</span>
            <span className="text-[10px] text-[var(--text-muted)] capitalize">{s.priority}</span>
          </li>
        ))}
      </ul>
      <div className="relative flex gap-2">
        <button
          onClick={createAll}
          disabled={creating || !selected.size}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition disabled:opacity-50"
        >
          <Check size={11} /> {creating ? 'Creating…' : `Create ${selected.size} issue${selected.size === 1 ? '' : 's'}`}
        </button>
        <button
          onClick={() => { setSubs([]); setSelected(new Set()); }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-white/5 transition"
        >
          <XIcon size={11} /> Cancel
        </button>
        <button
          onClick={generate}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-white/5 transition disabled:opacity-50"
        >
          <Wand2 size={11} className={loading ? 'animate-pulse' : ''} /> Regenerate
        </button>
      </div>
    </div>
  );
}
