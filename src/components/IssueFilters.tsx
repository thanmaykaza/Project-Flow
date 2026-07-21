import { Search, X } from 'lucide-react';

export interface FilterState {
  query: string;
  status: string[];
  priority: string[];
  type: string[];
}

interface Props {
  state: FilterState;
  onChange: (s: FilterState) => void;
  showStatus?: boolean;
}

const STATUSES = ['open', 'in_progress', 'review', 'done', 'closed'];
const PRIORITIES = ['critical', 'high', 'medium', 'low'];
const TYPES = ['bug', 'task', 'feature'];

export const emptyFilters: FilterState = { query: '', status: [], priority: [], type: [] };

export default function IssueFilters({ state, onChange, showStatus = true }: Props) {
  const toggle = (key: 'status' | 'priority' | 'type', value: string) => {
    const current = state[key];
    onChange({ ...state, [key]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] });
  };

  const reset = () => onChange(emptyFilters);
  const isFiltered = state.query || state.status.length || state.priority.length || state.type.length;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={state.query}
            onChange={(e) => onChange({ ...state, query: e.target.value })}
            placeholder="Search issues by title…"
            className="w-full glow-input pl-9 pr-3 py-2 text-sm"
          />
        </div>
        {isFiltered && (
          <button onClick={reset} className="chip">
            <X size={11} /> Clear
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
        {showStatus && (
          <>
            <span className="text-[var(--text-muted)] uppercase tracking-wider mr-1">Status</span>
            {STATUSES.map((s) => (
              <button
                key={s}
                onClick={() => toggle('status', s)}
                className={`chip ${state.status.includes(s) ? 'chip-active' : ''}`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
            <span className="w-px h-4 bg-[var(--border-subtle)] mx-1" />
          </>
        )}
        <span className="text-[var(--text-muted)] uppercase tracking-wider mr-1">Type</span>
        {TYPES.map((t) => (
          <button
            key={t}
            onClick={() => toggle('type', t)}
            className={`chip ${state.type.includes(t) ? 'chip-active' : ''}`}
          >
            {t}
          </button>
        ))}
        <span className="w-px h-4 bg-[var(--border-subtle)] mx-1" />
        <span className="text-[var(--text-muted)] uppercase tracking-wider mr-1">Priority</span>
        {PRIORITIES.map((p) => (
          <button
            key={p}
            onClick={() => toggle('priority', p)}
            className={`chip ${state.priority.includes(p) ? 'chip-active' : ''}`}
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

export function applyFilters<T extends { title: string; status: string; priority: string; type: string }>(
  items: T[],
  filters: FilterState
): T[] {
  const q = filters.query.trim().toLowerCase();
  return items.filter((i) => {
    if (q && !i.title.toLowerCase().includes(q)) return false;
    if (filters.status.length && !filters.status.includes(i.status)) return false;
    if (filters.priority.length && !filters.priority.includes(i.priority)) return false;
    if (filters.type.length && !filters.type.includes(i.type)) return false;
    return true;
  });
}
