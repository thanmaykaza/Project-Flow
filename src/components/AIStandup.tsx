import { useState } from 'react';
import { Coffee, Wand2, Copy, Check } from 'lucide-react';
import { aiStandup } from '../lib/api';
import { useToast } from './Toast';

interface Issue {
  title: string;
  status: string;
  updated_at: string;
  projects?: { name: string; key: string };
}

export default function AIStandup({ issues }: { issues: Issue[] }) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { success, error } = useToast();

  const generate = async () => {
    if (!issues.length) {
      error('Nothing assigned to draft a standup from.');
      return;
    }
    setLoading(true);
    setText('');
    const result = await aiStandup(issues);
    if (result) {
      setText(result);
      success('Standup ready');
    } else {
      error("Couldn't generate — try again.");
    }
    setLoading(false);
  };

  const copy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      error('Copy failed');
    }
  };

  return (
    <div className="ai-surface p-4">
      <div className="relative flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand-warm)' }}>
            <Coffee size={13} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">Daily Standup</p>
            <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">draft from your assigned work</p>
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
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium btn-vibrant disabled:opacity-50"
          >
            <Wand2 size={11} className={loading ? 'animate-pulse' : ''} />
            {loading ? 'Drafting…' : text ? 'Regenerate' : 'Draft standup'}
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
          <p className="text-xs text-[var(--text-muted)]">Click "Draft standup" to get a yesterday/today/blockers summary based on your assigned issues.</p>
        )}
      </div>
    </div>
  );
}
