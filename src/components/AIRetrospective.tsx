import { useState } from 'react';
import { History, Wand2, Copy, Check } from 'lucide-react';
import { aiRetrospective } from '../lib/api';
import { useToast } from './Toast';

interface Props {
  doneIssues: Array<{ title: string; type: string; priority: string }>;
}

export default function AIRetrospective({ doneIssues }: Props) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { error } = useToast();

  const generate = async () => {
    setLoading(true);
    setText('');
    const result = await aiRetrospective(doneIssues);
    if (result) setText(result);
    else error('Could not generate retro.');
    setLoading(false);
  };

  const copy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="ai-surface p-4">
      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand)' }}>
            <History size={13} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Retrospective</p>
            <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">{doneIssues.length} completed issue{doneIssues.length === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {text && (
            <button
              onClick={copy}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-white/5 transition"
              title="Copy"
            >
              {copied ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
            </button>
          )}
          <button
            onClick={generate}
            disabled={loading || !doneIssues.length}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium btn-vibrant disabled:opacity-40"
          >
            <Wand2 size={11} className={loading ? 'animate-pulse' : ''} />
            {loading ? 'Drafting…' : text ? 'Regenerate' : 'Generate retro'}
          </button>
        </div>
      </div>
      <div className="relative">
        {loading && !text ? (
          <div className="space-y-2">
            <div className="skel h-4 w-10/12" />
            <div className="skel h-4 w-9/12" />
            <div className="skel h-4 w-8/12" />
          </div>
        ) : text ? (
          <pre className="text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap font-sans">{text}</pre>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            {doneIssues.length ? 'Click "Generate retro" to summarize what went well, areas to improve, and action items.' : 'Mark some issues as done to enable retrospective analysis.'}
          </p>
        )}
      </div>
    </div>
  );
}
