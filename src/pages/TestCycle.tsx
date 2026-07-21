import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Check, X as XIcon, Ban, MinusCircle, PlayCircle, ChevronDown, ChevronRight } from 'lucide-react';
import { getTestCycle, getCycleCases, setCycleCaseStatus, updateTestCycle } from '../lib/api';
import { useToast } from '../components/Toast';

interface Cycle {
  id: string;
  name: string;
  description: string;
  status: string;
  project_id: string;
}

interface CycleCase {
  id: string;
  cycle_id: string;
  test_case_id: string;
  status: 'not_run' | 'pass' | 'fail' | 'blocked' | 'skipped';
  notes: string;
  executed_at: string | null;
  test_cases: {
    id: string;
    title: string;
    preconditions: string;
    steps: string[];
    expected_result: string;
  };
}

const STATUS_BTNS: Array<{ key: 'pass' | 'fail' | 'blocked' | 'skipped'; label: string; icon: any; cls: string }> = [
  { key: 'pass', label: 'Pass', icon: Check, cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25' },
  { key: 'fail', label: 'Fail', icon: XIcon, cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25' },
  { key: 'blocked', label: 'Blocked', icon: Ban, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25' },
  { key: 'skipped', label: 'Skip', icon: MinusCircle, cls: 'bg-slate-500/15 text-slate-300 border-slate-500/30 hover:bg-slate-500/25' },
];

const STATUS_COLORS: Record<string, string> = {
  pass: 'var(--accent-emerald)',
  fail: 'var(--accent-rose)',
  blocked: 'var(--accent-amber)',
  skipped: '#94a3b8',
  not_run: '#475569',
};

export default function TestCycle() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const { success, error } = useToast();
  const [cycle, setCycle] = useState<Cycle | null>(null);
  const [cases, setCases] = useState<CycleCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [cyRes, ccRes] = await Promise.all([getTestCycle(id), getCycleCases(id)]);
    setCycle(cyRes.data as Cycle);
    setCases((ccRes.data as CycleCase[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggle = (id: string) => {
    const next = new Set(openIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    setOpenIds(next);
  };

  const setStatus = async (cc: CycleCase, status: CycleCase['status']) => {
    if (!user) return;
    const before = cases;
    setCases(cases.map((c) => c.id === cc.id ? { ...c, status, executed_at: new Date().toISOString() } : c));
    const { error: err } = await setCycleCaseStatus(cc.id, status, cc.notes, user.id);
    if (err) {
      setCases(before);
      error('Could not save');
    }
  };

  const setNotes = (id: string, notes: string) => {
    setCases(cases.map((c) => c.id === id ? { ...c, notes } : c));
  };

  const flushNotes = async (cc: CycleCase) => {
    if (!user) return;
    await setCycleCaseStatus(cc.id, cc.status, cc.notes, user.id);
  };

  const completeCycle = async () => {
    if (!cycle) return;
    const { error: err } = await updateTestCycle(cycle.id, { status: 'completed' });
    if (err) error('Could not complete');
    else { success('Cycle marked completed'); setCycle({ ...cycle, status: 'completed' }); }
  };

  if (loading) return <div className="flex justify-center py-20"><div className="spinner spinner-lg" /></div>;
  if (!cycle) return <div className="text-center py-12 text-[var(--text-muted)]">Cycle not found</div>;

  const total = cases.length;
  const counts = {
    pass: cases.filter((c) => c.status === 'pass').length,
    fail: cases.filter((c) => c.status === 'fail').length,
    blocked: cases.filter((c) => c.status === 'blocked').length,
    skipped: cases.filter((c) => c.status === 'skipped').length,
    not_run: cases.filter((c) => c.status === 'not_run').length,
  };
  const done = total - counts.not_run;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <Link to={`/projects/${cycle.project_id}/tests`} className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)]">
        <ArrowLeft size={14} /> All cycles
      </Link>

      <div className="glass-card p-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)] mb-1">
              <PlayCircle size={11} /> Test Cycle · {cycle.status}
            </div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">{cycle.name}</h1>
            {cycle.description && <p className="text-xs text-[var(--text-secondary)] mt-1">{cycle.description}</p>}
          </div>
          {cycle.status !== 'completed' && (
            <button onClick={completeCycle} className="px-3 py-1.5 btn-ghost text-xs">Mark cycle completed</button>
          )}
        </div>

        <div className="mt-4">
          <div className="flex h-2 w-full rounded-full overflow-hidden bg-[var(--bg-elevated)]">
            {(['pass', 'fail', 'blocked', 'skipped'] as const).map((k) => {
              const v = counts[k];
              if (!v) return null;
              return <div key={k} style={{ width: `${(v / total) * 100}%`, background: STATUS_COLORS[k] }} />;
            })}
          </div>
          <div className="flex items-center justify-between mt-2 text-[11px]">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-emerald-300">{counts.pass} pass</span>
              <span className="text-rose-300">{counts.fail} fail</span>
              <span className="text-amber-300">{counts.blocked} blocked</span>
              <span className="text-slate-300">{counts.skipped} skipped</span>
              <span className="text-[var(--text-muted)]">{counts.not_run} pending</span>
            </div>
            <span className="text-[var(--text-muted)] font-mono">{pct}% · {done}/{total}</span>
          </div>
        </div>
      </div>

      {cases.length === 0 ? (
        <div className="glass-card p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">This cycle has no test cases yet.</p>
        </div>
      ) : (
        <div className="glass-card divide-y divide-[var(--border-subtle)]">
          {cases.map((cc, idx) => {
            const open = openIds.has(cc.id);
            return (
              <div key={cc.id} className="px-3.5 py-3">
                <div className="flex items-start gap-3">
                  <button onClick={() => toggle(cc.id)} className="mt-0.5 text-[var(--text-muted)]">
                    {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                  <span className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5 w-12 flex-shrink-0">TC-{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--text-primary)] font-medium">{cc.test_cases.title}</p>
                    {open && (
                      <div className="mt-2 space-y-2 text-[11px]">
                        {cc.test_cases.preconditions && (
                          <div>
                            <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">Preconditions</p>
                            <p className="text-[var(--text-secondary)]">{cc.test_cases.preconditions}</p>
                          </div>
                        )}
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-1">Steps</p>
                          <ol className="space-y-0.5 list-decimal list-inside text-[var(--text-primary)] leading-relaxed">
                            {cc.test_cases.steps.map((s, i) => <li key={i} className="pl-1">{s}</li>)}
                          </ol>
                        </div>
                        {cc.test_cases.expected_result && (
                          <div>
                            <p className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mb-0.5">Expected</p>
                            <p className="text-[var(--accent-emerald)]">{cc.test_cases.expected_result}</p>
                          </div>
                        )}
                        <div>
                          <textarea
                            value={cc.notes || ''}
                            onChange={(e) => setNotes(cc.id, e.target.value)}
                            onBlur={() => flushNotes(cc)}
                            placeholder="Notes (saved on blur)"
                            rows={2}
                            className="w-full glow-input px-2 py-1.5 text-[11px] resize-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 flex-shrink-0">
                    {STATUS_BTNS.map((b) => {
                      const active = cc.status === b.key;
                      return (
                        <button
                          key={b.key}
                          onClick={() => setStatus(cc, b.key)}
                          className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium border transition ${active ? b.cls : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/[0.04]'}`}
                          title={b.label}
                        >
                          <b.icon size={10} /> {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
