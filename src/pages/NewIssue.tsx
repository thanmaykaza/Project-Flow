import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Sparkles, Wand2 } from 'lucide-react';
import { createIssue, getProject, aiDraftIssue } from '../lib/api';
import { useToast } from '../components/Toast';

export default function NewIssue() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const { success, error: showErr } = useToast();
  const [projectName, setProjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('task');
  const [priority, setPriority] = useState('medium');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleAIDraft = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    setAiError('');
    const draft = await aiDraftIssue(aiPrompt.trim());
    if (draft) {
      setTitle(draft.title);
      setDescription(draft.description);
      setType(draft.type);
      setPriority(draft.priority);
      setAiPrompt('');
    } else {
      setAiError("Couldn't draft — try rephrasing.");
    }
    setAiLoading(false);
  };

  useEffect(() => {
    if (projectId) {
      getProject(projectId).then(({ data }) => {
        if (data) setProjectName(data.name);
      });
    }
  }, [projectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !projectId) return;
    setError('');
    setSaving(true);

    const { data, error: err } = await createIssue({
      project_id: projectId,
      title,
      description,
      type,
      priority,
      reporter_id: user.id,
    });

    if (err) {
      setError(err.message || 'Failed to create issue');
      showErr('Failed to create issue');
      setSaving(false);
    } else if (data) {
      success('Issue created');
      navigate(`/issues/${data.id}`);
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
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Create New Issue</h1>
        {projectName && <p className="text-xs text-[var(--text-secondary)] mt-1">in <span className="text-[var(--accent-primary)]">{projectName}</span></p>}
      </div>

      {/* AI Draft */}
      <div className="ai-surface p-5 animate-fade-in-up stagger-2">
        <div className="relative">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-brand)' }}>
              <Sparkles size={13} className="text-white" />
            </div>
            <div>
              <p className="font-semibold text-[var(--text-primary)] text-sm">Draft with AI</p>
              <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider">describe it in one sentence</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAIDraft())}
              placeholder='e.g. "login button broken on safari"'
              disabled={aiLoading}
              className="flex-1 glow-input px-4 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={handleAIDraft}
              disabled={aiLoading || !aiPrompt.trim()}
              className="px-4 py-2.5 btn-vibrant text-xs font-medium flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Wand2 size={13} className={aiLoading ? 'animate-pulse' : ''} />
              {aiLoading ? 'Drafting…' : 'Draft'}
            </button>
          </div>
          {aiError && <p className="text-[11px] text-rose-300 mt-2">{aiError}</p>}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="glass-card p-5 space-y-4 animate-fade-in-up stagger-3">
        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-lg text-xs">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief summary of the issue"
            className="w-full glow-input px-4 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full styled-select px-3 py-2.5 text-sm">
              <option value="bug">Bug</option>
              <option value="task">Task</option>
              <option value="feature">Feature</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Priority</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full styled-select px-3 py-2.5 text-sm">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Detailed description of the issue…"
            className="w-full glow-input px-4 py-2.5 text-sm resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !title}
          className="w-full py-2.5 btn-vibrant text-xs font-medium disabled:opacity-40"
        >
          {saving ? 'Creating…' : 'Create Issue'}
        </button>
      </form>
    </div>
  );
}
