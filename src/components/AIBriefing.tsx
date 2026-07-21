import { useEffect, useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { aiBriefing } from '../lib/api';

interface Props {
  projects: number;
  openIssues: number;
  myIssues: number;
  recent: Array<{ title: string; type: string; status: string; priority: string }>;
}

export default function AIBriefing({ projects, openIssues, myIssues, recent }: Props) {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const result = await aiBriefing({ projects, openIssues, myIssues, recent });
    setText(result);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects, openIssues, myIssues, recent.length]);

  const [paragraph, ...rest] = text.split(/\n\n+/);
  const bulletBlock = rest.join('\n\n');

  return (
    <div className="ai-surface p-5 animate-fade-in-up">
      <div className="relative flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center gold-ring" style={{ background: 'var(--gradient-brand-warm)' }}>
            <Sparkles size={14} className="text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-[var(--text-primary)] text-sm">AI Briefing</h2>
            <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">live snapshot</p>
          </div>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-white/5 transition disabled:opacity-40"
          title="Regenerate"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && !text ? (
        <div className="space-y-2 relative">
          <div className="skel h-3 w-11/12" />
          <div className="skel h-3 w-9/12" />
          <div className="skel h-3 w-10/12" />
          <div className="skel h-3 mt-4 w-7/12" />
          <div className="skel h-3 w-8/12" />
        </div>
      ) : text ? (
        <div className="relative text-sm leading-relaxed">
          <p className="text-[var(--text-primary)] whitespace-pre-wrap text-balance">{paragraph}</p>
          {bulletBlock && (
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-1.5 text-[var(--text-secondary)] whitespace-pre-wrap text-[13px]">
              {bulletBlock}
            </div>
          )}
        </div>
      ) : (
        <p className="relative text-sm text-[var(--text-muted)]">Briefing unavailable right now.</p>
      )}
    </div>
  );
}
