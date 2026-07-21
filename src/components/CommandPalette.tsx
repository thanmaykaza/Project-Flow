import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Sparkles, ArrowRight, LayoutDashboard, FolderKanban, ListTodo, Plus, Loader2 } from 'lucide-react';
import { getProjects, getRecentIssues, aiAskProjects } from '../lib/api';

interface Project { id: string; name: string; key: string }
interface Issue {
  id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  projects?: { name: string; key: string };
}

const PAGES = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, hint: 'g d' },
  { label: 'Projects', to: '/projects', icon: FolderKanban, hint: 'g p' },
  { label: 'My Issues', to: '/my-issues', icon: ListTodo, hint: 'g i' },
  { label: 'New Project', to: '/projects/new', icon: Plus, hint: 'c' },
];

export default function CommandPalette({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [aiAnswer, setAiAnswer] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setAiAnswer('');
    getProjects().then((r) => setProjects(r.data as Project[]));
    getRecentIssues(50).then((r) => setIssues(r.data as Issue[]));
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const q = query.trim().toLowerCase();
  const matchedPages = useMemo(() => PAGES.filter((p) => !q || p.label.toLowerCase().includes(q)), [q]);
  const matchedProjects = useMemo(
    () => projects.filter((p) => !q || p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)).slice(0, 5),
    [q, projects]
  );
  const matchedIssues = useMemo(
    () => issues.filter((i) => !q || i.title.toLowerCase().includes(q) || i.projects?.key.toLowerCase().includes(q)).slice(0, 6),
    [q, issues]
  );

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleAsk = async () => {
    if (!q || aiLoading) return;
    setAiLoading(true);
    setAiAnswer('');
    const answer = await aiAskProjects(query, { projects, issues });
    setAiAnswer(answer || "I couldn't find an answer in your data.");
    setAiLoading(false);
  };

  if (!isOpen) return null;

  const noMatches = !matchedPages.length && !matchedProjects.length && !matchedIssues.length;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-md animate-fade-in-up" onClick={onClose} />
      <div
        className="relative w-full max-w-xl rounded-2xl overflow-hidden shadow-2xl animate-fade-in-up"
        style={{
          background: 'linear-gradient(145deg, rgba(20,20,44,0.98), rgba(36,38,72,0.95))',
          border: '1px solid var(--border-glow)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(139,122,255,0.15)',
        }}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border-subtle)]">
          <Search size={16} className="text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setAiAnswer(''); }}
            onKeyDown={(e) => e.key === 'Enter' && q && handleAsk()}
            placeholder="Search issues, projects, or ask AI anything…"
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
          />
          <kbd>esc</kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {q && (
            <button
              onClick={handleAsk}
              disabled={aiLoading}
              className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.04] transition border-b border-[var(--border-subtle)] disabled:opacity-60"
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand)' }}>
                {aiLoading ? <Loader2 size={13} className="text-white animate-spin" /> : <Sparkles size={13} className="text-white" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-[var(--text-primary)]">
                  <span className="text-[var(--accent-primary)] font-medium">Ask AI:</span> <span className="truncate">"{query}"</span>
                </p>
                <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider mt-0.5">answers using your projects &amp; issues</p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-muted)]" />
            </button>
          )}

          {aiAnswer && (
            <div className="px-4 py-3 border-b border-[var(--border-subtle)]" style={{ background: 'rgba(139,122,255,0.06)' }}>
              <p className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Sparkles size={10} /> AI Answer
              </p>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">{aiAnswer}</p>
            </div>
          )}

          {matchedPages.length > 0 && (
            <div>
              <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Navigation</p>
              {matchedPages.map((p) => (
                <button
                  key={p.to}
                  onClick={() => go(p.to)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.04] transition"
                >
                  <p.icon size={14} className="text-[var(--text-secondary)]" />
                  <span className="text-sm text-[var(--text-primary)] flex-1">{p.label}</span>
                  <kbd>{p.hint}</kbd>
                </button>
              ))}
            </div>
          )}

          {matchedProjects.length > 0 && (
            <div>
              <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Projects</p>
              {matchedProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => go(`/projects/${p.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.04] transition"
                >
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">{p.key}</span>
                  <span className="text-sm text-[var(--text-primary)] truncate">{p.name}</span>
                </button>
              ))}
            </div>
          )}

          {matchedIssues.length > 0 && (
            <div>
              <p className="px-4 pt-3 pb-1.5 text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Issues</p>
              {matchedIssues.map((i) => (
                <button
                  key={i.id}
                  onClick={() => go(`/issues/${i.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.04] transition"
                >
                  <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">{i.projects?.key}</span>
                  <span className="text-sm text-[var(--text-primary)] truncate flex-1">{i.title}</span>
                  <span className="text-[10px] text-[var(--text-muted)] capitalize">{i.status.replace('_', ' ')}</span>
                </button>
              ))}
            </div>
          )}

          {noMatches && !q && (
            <p className="px-4 py-6 text-xs text-[var(--text-muted)] text-center">Start typing to search or ask AI…</p>
          )}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border-subtle)] bg-black/20">
          <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1.5">
            <Sparkles size={10} className="text-gold" />
            Free AI · no key needed
          </p>
          <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
            <kbd>↵</kbd> <span>ask AI</span>
          </div>
        </div>
      </div>
    </div>
  );
}
