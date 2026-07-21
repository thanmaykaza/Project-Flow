import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TypeBadge, PriorityBadge } from './StatusBadge';

interface Issue {
  id: string;
  title: string;
  type: string;
  status: string;
  priority: string;
  issue_number: number;
  assignee_id?: string | null;
}

interface Props {
  issues: Issue[];
  projectKey: string;
  onMove: (issueId: string, newStatus: string) => void;
}

const COLUMNS: Array<{ key: string; label: string; color: string }> = [
  { key: 'open', label: 'Open', color: 'var(--accent-cyan)' },
  { key: 'in_progress', label: 'In Progress', color: 'var(--accent-amber)' },
  { key: 'review', label: 'Review', color: 'var(--accent-pink)' },
  { key: 'done', label: 'Done', color: 'var(--accent-emerald)' },
  { key: 'closed', label: 'Closed', color: '#64748b' },
];

export default function KanbanBoard({ issues, projectKey, onMove }: Props) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  const handleDrop = (status: string) => {
    if (draggingId) onMove(draggingId, status);
    setDraggingId(null);
    setOverCol(null);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      {COLUMNS.map((col) => {
        const colIssues = issues.filter((i) => i.status === col.key);
        return (
          <div
            key={col.key}
            className={`kanban-col ${overCol === col.key ? 'drop-target' : ''}`}
            onDragOver={(e) => { e.preventDefault(); setOverCol(col.key); }}
            onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
            onDrop={() => handleDrop(col.key)}
          >
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: col.color }} />
                <p className="text-xs font-semibold text-[var(--text-primary)]">{col.label}</p>
              </div>
              <span className="text-[10px] font-mono text-[var(--text-muted)]">{colIssues.length}</span>
            </div>
            <div className="space-y-2 flex-1">
              {colIssues.length === 0 && (
                <p className="text-[11px] text-[var(--text-muted)] text-center py-6">drop here</p>
              )}
              {colIssues.map((issue) => (
                <div
                  key={issue.id}
                  draggable
                  onDragStart={() => setDraggingId(issue.id)}
                  onDragEnd={() => { setDraggingId(null); setOverCol(null); }}
                  className={`kanban-card ${draggingId === issue.id ? 'dragging' : ''}`}
                >
                  <Link to={`/issues/${issue.id}`} className="block">
                    <p className="text-[10px] font-mono text-[var(--text-muted)] mb-1">
                      {projectKey}-{issue.issue_number}
                    </p>
                    <p className="text-xs font-medium text-[var(--text-primary)] mb-2 leading-snug line-clamp-3">
                      {issue.title}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <TypeBadge value={issue.type} />
                      <PriorityBadge value={issue.priority} />
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
