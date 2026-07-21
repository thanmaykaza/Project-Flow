import { useEffect, useState } from 'react';
import { TestTube2, Plus, Wand2, ChevronDown, ChevronRight, Trash2, Check, X as XIcon } from 'lucide-react';
import { getTestCasesForIssue, createTestCase, deleteTestCase, aiGenerateTestCases } from '../lib/api';
import { useToast } from './Toast';

interface TestCase {
  id: string;
  issue_id: string | null;
  project_id: string;
  title: string;
  preconditions: string;
  steps: string[];
  expected_result: string;
}

interface Props {
  issue: { id: string; title: string; description: string; type: string; project_id: string };
  reporterId: string;
}

export default function IssueTestCases({ issue, reporterId }: Props) {
  const { success, error } = useToast();
  const [cases, setCases] = useState<TestCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const [aiLoading, setAiLoading] = useState(false);
  const [draft, setDraft] = useState<{ title: string; preconditions: string; steps: string; expected_result: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [setupNeeded, setSetupNeeded] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error: err } = await getTestCasesForIssue(issue.id);
    if (err && (err.code === '42P01' || /does not exist/i.test(err.message || ''))) {
      setSetupNeeded(true);
    } else if (err) {
      // Other errors — show empty
    } else {
      setCases((data as TestCase[]) || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issue.id]);

  const toggle = (id: string) => {
    const next = new Set(openIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setOpenIds(next);
  };

  const aiGenerate = async () => {
    setAiLoading(true);
    const generated = await aiGenerateTestCases(issue);
    if (!generated.length) {
      error('Could not generate test cases');
      setAiLoading(false);
      return;
    }
    const created = await Promise.all(
      generated.map((g) =>
        createTestCase({
          issue_id: issue.id,
          project_id: issue.project_id,
          title: g.title,
          preconditions: g.preconditions,
          steps: g.steps,
          expected_result: g.expected_result,
          reporter_id: reporterId,
        })
      )
    );
    const ok = created.filter((r) => r.data).map((r) => r.data as TestCase);
    setCases([...cases, ...ok]);
    success(`Generated ${ok.length} test case${ok.length === 1 ? '' : 's'}`);
    setAiLoading(false);
  };

  const startManual = () => {
    setDraft({ title: '', preconditions: '', steps: '', expected_result: '' });
  };

  const saveDraft = async () => {
    if (!draft || !draft.title.trim()) return;
    setSaving(true);
    const steps = draft.steps.split('\n').map((s) => s.trim()).filter(Boolean);
    const { data, error: err } = await createTestCase({
      issue_id: issue.id,
      project_id: issue.project_id,
      title: draft.title.trim(),
      preconditions: draft.preconditions,
      steps,
      expected_result: draft.expected_result,
      reporter_id: reporterId,
    });
    if (err || !data) {
      error('Failed to save');
    } else {
      setCases([...cases, data as TestCase]);
      setDraft(null);
      success('Test case added');
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    const before = cases;
    setCases(cases.filter((c) => c.id !== id));
    const { error: err } = await deleteTestCase(id);
    if (err) {
      setCases(before);
      error('Could not delete');
    } else {
      success('Deleted');
    }
  };

  if (setupNeeded) {
    return (
      <div className="glass-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <TestTube2 size={13} className="text-[var(--accent-primary)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">Test cases</p>
        </div>
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <p className="mb-2">Test management isn't set up yet. Run <code className="text-[var(--accent-primary)]">supabase-schema-tests.sql</code> in your Supabase SQL editor, then reload.</p>
          <p className="text-[10px] text-[var(--text-muted)]">File location: <code>~/projectflow/supabase-schema-tests.sql</code></p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TestTube2 size={13} className="text-[var(--accent-primary)]" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">Test cases</p>
          <span className="text-[10px] text-[var(--text-muted)]">({cases.length})</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={startManual}
            className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition px-2 py-1 rounded-md hover:bg-white/[0.04]"
          >
            <Plus size={11} /> New
          </button>
          <button
            onClick={aiGenerate}
            disabled={aiLoading}
            className="flex items-center gap-1 text-[11px] text-[var(--accent-primary)] hover:opacity-80 transition px-2 py-1 rounded-md hover:bg-white/[0.04] disabled:opacity-50"
          >
            <Wand2 size={11} className={aiLoading ? 'animate-pulse' : ''} />
            {aiLoading ? 'Generating…' : 'AI Generate'}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2"><div className="skel h-8" /><div className="skel h-8 w-11/12" /></div>
      ) : cases.length === 0 && !draft ? (
        <p className="text-xs text-[var(--text-muted)] py-2">No test cases yet — generate with AI or add one manually.</p>
      ) : null}

      <ul className="space-y-1.5">
        {cases.map((tc, idx) => {
          const open = openIds.has(tc.id);
          return (
            <li key={tc.id} className="border border-[var(--border-subtle)] rounded-lg overflow-hidden">
              <button
                onClick={() => toggle(tc.id)}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/[0.03] transition"
              >
                {open ? <ChevronDown size={12} className="text-[var(--text-muted)]" /> : <ChevronRight size={12} className="text-[var(--text-muted)]" />}
                <span className="text-[10px] font-mono text-[var(--text-muted)]">TC-{idx + 1}</span>
                <span className="text-xs text-[var(--text-primary)] truncate flex-1 text-left">{tc.title}</span>
                <span className="text-[10px] text-[var(--text-muted)]">{tc.steps.length} step{tc.steps.length === 1 ? '' : 's'}</span>
                <span
                  onClick={(e) => { e.stopPropagation(); if (confirm('Delete this test case?')) remove(tc.id); }}
                  className="p-1 rounded hover:bg-rose-500/10 text-[var(--text-muted)] hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 size={11} />
                </span>
              </button>
              {open && (
                <div className="px-3 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 space-y-2">
                  {tc.preconditions && (
                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">Preconditions</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{tc.preconditions}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">Steps</p>
                    <ol className="space-y-0.5 list-decimal list-inside text-[11px] text-[var(--text-primary)] leading-relaxed">
                      {tc.steps.map((s, i) => <li key={i} className="pl-1">{s}</li>)}
                    </ol>
                  </div>
                  {tc.expected_result && (
                    <div>
                      <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">Expected result</p>
                      <p className="text-[11px] text-[var(--accent-emerald)]">{tc.expected_result}</p>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {draft && (
        <div className="border border-[var(--border-glow)] rounded-lg p-3 space-y-2 bg-[var(--bg-elevated)]/40">
          <input
            autoFocus
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Title (e.g., User can submit form with valid data)"
            className="w-full glow-input px-3 py-1.5 text-xs"
          />
          <input
            value={draft.preconditions}
            onChange={(e) => setDraft({ ...draft, preconditions: e.target.value })}
            placeholder="Preconditions (optional)"
            className="w-full glow-input px-3 py-1.5 text-[11px]"
          />
          <textarea
            value={draft.steps}
            onChange={(e) => setDraft({ ...draft, steps: e.target.value })}
            placeholder={'One step per line'}
            rows={3}
            className="w-full glow-input px-3 py-1.5 text-[11px] resize-none"
          />
          <input
            value={draft.expected_result}
            onChange={(e) => setDraft({ ...draft, expected_result: e.target.value })}
            placeholder="Expected result"
            className="w-full glow-input px-3 py-1.5 text-[11px]"
          />
          <div className="flex gap-2">
            <button
              onClick={saveDraft}
              disabled={saving || !draft.title.trim()}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition disabled:opacity-50"
            >
              <Check size={11} /> {saving ? 'Saving…' : 'Save'}
            </button>
            <button
              onClick={() => setDraft(null)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-white/5 transition"
            >
              <XIcon size={11} /> Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

