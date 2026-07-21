import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Plus, TestTube2, PlayCircle, ChevronRight, Check, X as XIcon, Trash2 } from 'lucide-react';
import {
  getProject,
  getTestCasesForProject,
  getTestCycles,
  getCycleCases,
  createTestCycle,
  addCasesToCycle,
  deleteTestCycle,
} from '../lib/api';
import { useToast } from '../components/Toast';

interface Project { id: string; name: string; key: string }
interface TestCase {
  id: string;
  issue_id: string | null;
  project_id: string;
  title: string;
  steps: string[];
  issues?: { title: string; issue_number: number };
}
interface Cycle {
  id: string;
  name: string;
  description: string;
  status: string;
  created_at: string;
}

export default function Tests() {
  const { id: projectId } = useParams<{ id: string }>();
  const { user } = useUser();
  const { success, error } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [cases, setCases] = useState<TestCase[]>([]);
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const [cycleCounts, setCycleCounts] = useState<Record<string, { total: number; pass: number; fail: number; blocked: number; notRun: number }>>({});
  const [loading, setLoading] = useState(true);
  const [setupNeeded, setSetupNeeded] = useState(false);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newCycle, setNewCycle] = useState<{ name: string; description: string; selectedCases: Set<string> } | null>(null);

  const load = async () => {
    if (!projectId) return;
    setLoading(true);
    const projRes = await getProject(projectId);
    setProject(projRes.data);
    const [casesRes, cyclesRes] = await Promise.all([
      getTestCasesForProject(projectId),
      getTestCycles(projectId),
    ]);
    if (casesRes.error && /does not exist/i.test(casesRes.error.message || '')) {
      setSetupNeeded(true);
      setLoading(false);
      return;
    }
    setCases((casesRes.data as TestCase[]) || []);
    setCycles((cyclesRes.data as Cycle[]) || []);
    // counts
    const counts: typeof cycleCounts = {};
    await Promise.all(
      ((cyclesRes.data as Cycle[]) || []).map(async (cy) => {
        const { data } = await getCycleCases(cy.id);
        const total = (data || []).length;
        const pass = (data || []).filter((d: any) => d.status === 'pass').length;
        const fail = (data || []).filter((d: any) => d.status === 'fail').length;
        const blocked = (data || []).filter((d: any) => d.status === 'blocked').length;
        const notRun = (data || []).filter((d: any) => d.status === 'not_run').length;
        counts[cy.id] = { total, pass, fail, blocked, notRun };
      })
    );
    setCycleCounts(counts);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter((c) => c.title.toLowerCase().includes(q));
  }, [cases, query]);

  const startCycle = () => {
    setNewCycle({ name: '', description: '', selectedCases: new Set(cases.map((c) => c.id)) });
  };

  const toggleSelect = (id: string) => {
    if (!newCycle) return;
    const next = new Set(newCycle.selectedCases);
    if (next.has(id)) next.delete(id); else next.add(id);
    setNewCycle({ ...newCycle, selectedCases: next });
  };

  const submitCycle = async () => {
    if (!projectId || !user || !newCycle?.name.trim()) return;
    setCreating(true);
    const { data, error: err } = await createTestCycle({
      project_id: projectId,
      name: newCycle.name.trim(),
      description: newCycle.description,
      reporter_id: user.id,
    });
    if (err || !data) {
      error('Could not create cycle');
      setCreating(false);
      return;
    }
    if (newCycle.selectedCases.size) {
      await addCasesToCycle((data as Cycle).id, [...newCycle.selectedCases]);
    }
    success('Cycle created');
    setNewCycle(null);
    setCreating(false);
    load();
  };

  const removeCycle = async (id: string) => {
    if (!confirm('Delete this cycle? Execution data will be lost.')) return;
    const before = cycles;
    setCycles(cycles.filter((c) => c.id !== id));
    const { error: err } = await deleteTestCycle(id);
    if (err) {
      setCycles(before);
      error('Could not delete');
    } else {
      success('Cycle deleted');
    }
  };

  if (setupNeeded) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link to={`/projects/${projectId}`} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)]">
          <ArrowLeft size={14} /> Back to project
        </Link>
        <div className="glass-card p-6">
          <div className="flex items-center gap-2 mb-3">
            <TestTube2 size={16} className="text-[var(--accent-primary)]" />
            <h1 className="text-lg font-semibold">Test management setup</h1>
          </div>
          <p className="text-sm text-[var(--text-secondary)] mb-3 leading-relaxed">
            Tests aren't set up yet. Run this SQL in the Supabase SQL Editor for your project, then return here:
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            File: <code className="text-[var(--accent-primary)]">~/projectflow/supabase-schema-tests.sql</code>
          </p>
        </div>
      </div>
    );
  }

  if (loading) return <div className="flex justify-center py-20"><div className="spinner spinner-lg" /></div>;
  if (!project) return <div className="text-center py-12 text-[var(--text-muted)]">Project not found</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Link to={`/projects/${projectId}`} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)]">
        <ArrowLeft size={14} /> Back to {project.name}
      </Link>

      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Tests</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {cases.length} test case{cases.length === 1 ? '' : 's'} · {cycles.length} cycle{cycles.length === 1 ? '' : 's'}
          </p>
        </div>
        <button
          onClick={startCycle}
          disabled={!cases.length}
          className="flex items-center gap-2 px-4 py-2 btn-vibrant text-xs font-medium disabled:opacity-40"
        >
          <Plus size={14} /> New Cycle
        </button>
      </div>

      {/* Cycles */}
      <div className="space-y-2">
        <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">Test cycles</p>
        {cycles.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No cycles yet. Create one to start running tests.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {cycles.map((cy) => {
              const c = cycleCounts[cy.id] || { total: 0, pass: 0, fail: 0, blocked: 0, notRun: 0 };
              const done = c.total - c.notRun;
              const pct = c.total ? Math.round((done / c.total) * 100) : 0;
              return (
                <div key={cy.id} className="glass-card p-4 group">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Link to={`/cycles/${cy.id}`} className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{cy.name}</p>
                      {cy.description && <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">{cy.description}</p>}
                    </Link>
                    <button onClick={() => removeCycle(cy.id)} className="opacity-0 group-hover:opacity-100 transition p-1 text-rose-300 hover:bg-rose-500/10 rounded">
                      <Trash2 size={11} />
                    </button>
                  </div>
                  <div className="flex h-1.5 w-full rounded-full overflow-hidden bg-[var(--bg-elevated)] mb-2">
                    {c.pass > 0 && <div style={{ width: `${(c.pass / c.total) * 100}%`, background: 'var(--accent-emerald)' }} />}
                    {c.fail > 0 && <div style={{ width: `${(c.fail / c.total) * 100}%`, background: 'var(--accent-rose)' }} />}
                    {c.blocked > 0 && <div style={{ width: `${(c.blocked / c.total) * 100}%`, background: 'var(--accent-amber)' }} />}
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-emerald-300">{c.pass} pass</span>
                      <span className="text-rose-300">{c.fail} fail</span>
                      <span className="text-amber-300">{c.blocked} blocked</span>
                      <span className="text-[var(--text-muted)]">{c.notRun} pending</span>
                    </div>
                    <Link to={`/cycles/${cy.id}`} className="text-[var(--accent-primary)] flex items-center gap-1">
                      <PlayCircle size={11} /> Run
                    </Link>
                  </div>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">{pct}% complete · {c.total} cases</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Test Cases */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">All test cases</p>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            className="glow-input px-2.5 py-1 text-xs w-48"
          />
        </div>
        {filteredCases.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-2">No test cases yet. Create test cases on individual issues to populate this list.</p>
        ) : (
          <div className="glass-card divide-y divide-[var(--border-subtle)]">
            {filteredCases.map((tc, idx) => (
              <div key={tc.id} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-white/[0.02] transition">
                <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0">TC-{idx + 1}</span>
                <span className="text-xs text-[var(--text-primary)] truncate flex-1">{tc.title}</span>
                {tc.issues && (
                  <Link
                    to={`/issues/${tc.issue_id}`}
                    className="text-[10px] text-[var(--accent-primary)] hover:underline flex-shrink-0 flex items-center gap-1"
                  >
                    {project.key}-{tc.issues.issue_number}
                    <ChevronRight size={10} />
                  </Link>
                )}
                <span className="text-[10px] text-[var(--text-muted)] flex-shrink-0">{tc.steps.length} step{tc.steps.length === 1 ? '' : 's'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New cycle modal */}
      {newCycle && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !creating && setNewCycle(null)} />
          <div className="relative w-full max-w-lg glass-card p-5 animate-fade-in-up">
            <h2 className="text-base font-semibold text-[var(--text-primary)] mb-3">New test cycle</h2>
            <div className="space-y-3">
              <input
                autoFocus
                value={newCycle.name}
                onChange={(e) => setNewCycle({ ...newCycle, name: e.target.value })}
                placeholder="Cycle name (e.g. Sprint 14 regression)"
                className="w-full glow-input px-3 py-2 text-sm"
              />
              <textarea
                value={newCycle.description}
                onChange={(e) => setNewCycle({ ...newCycle, description: e.target.value })}
                placeholder="Description (optional)"
                rows={2}
                className="w-full glow-input px-3 py-2 text-xs resize-none"
              />
              <div>
                <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-1.5">
                  Test cases ({newCycle.selectedCases.size}/{cases.length})
                </p>
                <div className="max-h-56 overflow-y-auto space-y-1 border border-[var(--border-subtle)] rounded-lg p-2">
                  {cases.length === 0 && <p className="text-xs text-[var(--text-muted)] p-2">No test cases — create some on issues first.</p>}
                  {cases.map((tc) => (
                    <label key={tc.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-white/[0.04] rounded cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newCycle.selectedCases.has(tc.id)}
                        onChange={() => toggleSelect(tc.id)}
                        className="accent-violet-500"
                      />
                      <span className="text-xs text-[var(--text-primary)] truncate flex-1">{tc.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={submitCycle}
                  disabled={creating || !newCycle.name.trim()}
                  className="flex items-center gap-1.5 px-3 py-2 btn-vibrant text-xs font-medium disabled:opacity-40"
                >
                  <Check size={12} /> {creating ? 'Creating…' : 'Create cycle'}
                </button>
                <button
                  onClick={() => setNewCycle(null)}
                  disabled={creating}
                  className="flex items-center gap-1.5 px-3 py-2 btn-ghost text-xs"
                >
                  <XIcon size={12} /> Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
