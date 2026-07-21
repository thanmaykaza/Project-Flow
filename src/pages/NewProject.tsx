import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Sparkles, Wand2 } from 'lucide-react';
import { createProject, createIssue, aiProjectKickoff } from '../lib/api';
import { useToast } from '../components/Toast';

type StarterIssue = { title: string; type: 'bug' | 'task' | 'feature'; priority: 'low' | 'medium' | 'high' | 'critical' };

export default function NewProject() {
  const navigate = useNavigate();
  const { user } = useUser();
  const { success, error: showErr } = useToast();
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [starters, setStarters] = useState<StarterIssue[]>([]);
  const [includeStarters, setIncludeStarters] = useState(true);

  const handleKickoff = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    const draft = await aiProjectKickoff(aiPrompt.trim());
    if (draft) {
      setName(draft.name);
      setKey(draft.key);
      setDescription(draft.description);
      setStarters(draft.starterIssues || []);
      setAiPrompt('');
    } else {
      setAiError("Couldn't generate — try rephrasing.");
    }
    setAiLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setSaving(true);

    const { data, error: err } = await createProject({
      name,
      key: key.toUpperCase(),
      description,
      owner_id: user.id,
    });

    if (err) {
      setError(err.message || 'Failed to create project');
      showErr('Failed to create project');
      setSaving(false);
      return;
    }
    if (data) {
      if (includeStarters && starters.length) {
        await Promise.all(
          starters.map((s) =>
            createIssue({
              project_id: data.id,
              title: s.title,
              description: '',
              type: s.type,
              priority: s.priority,
              reporter_id: user.id,
            })
          )
        );
      }
      success('Project created');
      navigate(`/projects/${data.id}`);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors animate-fade-in-up"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <div className="animate-fade-in-up stagger-1">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Create New Project</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">Set up a new project to start tracking issues</p>
      </div>

      {/* AI Kickoff */}
      <div className="ai-surface p-5 animate-fade-in-up stagger-2">
        <div className="relative">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand)' }}>
              <Sparkles size={13} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-[var(--text-primary)] text-sm">AI Project Kickoff</p>
              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">describe your project — get name, key, description &amp; starter issues</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleKickoff())}
              placeholder='e.g. "internal tool to track customer feedback from interviews"'
              disabled={aiLoading}
              className="flex-1 glow-input px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={handleKickoff}
              disabled={aiLoading || !aiPrompt.trim()}
              className="px-4 py-2.5 btn-vibrant text-xs font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Wand2 size={13} className={aiLoading ? 'animate-pulse' : ''} />
              {aiLoading ? 'Kicking off…' : 'Generate'}
            </button>
          </div>
          {aiError && <p className="text-[11px] text-rose-300 mt-2">{aiError}</p>}

          {starters.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider">Starter issues</p>
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input type="checkbox" checked={includeStarters} onChange={(e) => setIncludeStarters(e.target.checked)} className="accent-violet-500" />
                  create with project
                </label>
              </div>
              <div className="space-y-1.5">
                {starters.map((s, i) => (
                  <div key={i} className="flex items-center gap-2 text-[11px] px-3 py-2 rounded-lg bg-[var(--bg-elevated)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] flex-shrink-0" />
                    <span className="flex-1 text-[var(--text-primary)] truncate">{s.title}</span>
                    <span className="text-[var(--text-muted)] capitalize">{s.type}</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)] capitalize">{s.priority}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-5 space-y-4 animate-fade-in-up stagger-3">
        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Project Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Frontend App"
            className="w-full glow-input px-4 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Project Key</label>
          <input
            type="text"
            required
            maxLength={10}
            value={key}
            onChange={(e) => setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="e.g. FRONT"
            className="w-full glow-input px-4 py-2.5 text-sm uppercase tracking-wider"
          />
          <p className="text-[10px] text-[var(--text-muted)] mt-1">Short identifier used as a prefix for all issues</p>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Brief description of the project…"
            className="w-full glow-input px-4 py-2.5 text-sm resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !name || !key}
          className="w-full py-2.5 btn-vibrant text-xs font-medium disabled:opacity-40"
        >
          {saving ? 'Creating…' : 'Create Project'}
        </button>
      </form>
    </div>
  );
}
