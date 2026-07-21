import { useState } from 'react';
import { ListChecks, Wand2, Check, X as XIcon } from 'lucide-react';
import { aiAcceptanceCriteria, updateIssue } from '../lib/api';
import { useToast } from './Toast';

interface Props {
  issue: { id: string; title: string; description: string; type: string };
  onApplied: (newDescription: string) => void;
}

export default function AIAcceptanceCriteria({ issue, onApplied }: Props) {
  const [criteria, setCriteria] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { success, error } = useToast();

  const generate = async () => {
    setLoading(true);
    const result = await aiAcceptanceCriteria(issue);
    if (result.length) setCriteria(result);
    else error("Couldn't generate criteria.");
    setLoading(false);
  };

  const apply = async () => {
    const block = '\n\n**Acceptance Criteria**\n' + criteria.map((c) => `- ${c}`).join('\n');
    const newDesc = (issue.description || '').includes('Acceptance Criteria')
      ? issue.description.replace(/\n*\*\*Acceptance Criteria\*\*[\s\S]*$/, '') + block
      : (issue.description || '') + block;
    const { data, error: err } = await updateIssue(issue.id, { description: newDesc });
    if (err || !data) {
      error('Could not save');
      return;
    }
    success('Acceptance criteria added');
    onApplied(newDesc);
    setCriteria([]);
  };

  if (!criteria.length) {
    return (
      <button
        onClick={generate}
        disabled={loading}
        className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 transition disabled:opacity-50"
      >
        <ListChecks size={12} className={loading ? 'animate-pulse' : ''} />
        {loading ? 'Drafting criteria…' : 'AI Acceptance Criteria'}
      </button>
    );
  }

  return (
    <div className="ai-surface p-4">
      <div className="relative flex items-center gap-2 mb-3">
        <ListChecks size={12} className="text-[var(--accent-primary)]" />
        <p className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider">Acceptance Criteria</p>
      </div>
      <ul className="relative space-y-1.5 mb-4">
        {criteria.map((c, i) => (
          <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-primary)] leading-relaxed">
            <span className="text-[var(--accent-primary)] flex-shrink-0 mt-0.5">▸</span>
            <span>{c}</span>
          </li>
        ))}
      </ul>
      <div className="relative flex gap-2">
        <button
          onClick={apply}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition"
        >
          <Check size={11} /> Append to description
        </button>
        <button
          onClick={() => setCriteria([])}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-white/5 transition"
        >
          <XIcon size={11} /> Dismiss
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
