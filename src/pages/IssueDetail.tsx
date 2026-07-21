import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useUser } from '../lib/auth';
import { ArrowLeft, Send, Sparkles, Wand2, Target, Check, X as XIcon } from 'lucide-react';
import { getIssue, updateIssue, getComments, createComment, aiSummarizeIssue, aiTriageIssue, aiSmartReply } from '../lib/api';
import { StatusBadge, PriorityBadge, TypeBadge } from '../components/StatusBadge';
import AIAcceptanceCriteria from '../components/AIAcceptanceCriteria';
import AISubtasks from '../components/AISubtasks';
import AISimilarIssues from '../components/AISimilarIssues';
import AIToneMenu from '../components/AIToneMenu';
import AIEffortBadge from '../components/AIEffortBadge';
import IssueTestCases from '../components/IssueTestCases';
import { useToast } from '../components/Toast';

interface Issue {
  id: string;
  title: string;
  description: string;
  type: string;
  status: string;
  priority: string;
  reporter_id: string;
  assignee_id: string | null;
  issue_number: number;
  project_id: string;
  created_at: string;
  updated_at: string;
  projects?: { name: string; key: string };
}

interface Comment {
  id: string;
  content: string;
  user_id: string;
  created_at: string;
}

export default function IssueDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useUser();
  const { success, error: showErr } = useToast();
  const [issue, setIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [commenting, setCommenting] = useState(false);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [triage, setTriage] = useState<{ type: string; priority: string; rationale: string } | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);

  // Inline editing
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [editingDesc, setEditingDesc] = useState(false);
  const [descDraft, setDescDraft] = useState('');

  const handleAiSummarize = async () => {
    if (!issue || aiLoading) return;
    setAiLoading(true);
    const result = await aiSummarizeIssue(issue, comments);
    setAiSummary(result || 'Could not generate summary right now.');
    setAiLoading(false);
  };

  const handleTriage = async () => {
    if (!issue || triageLoading) return;
    setTriageLoading(true);
    const result = await aiTriageIssue(issue);
    setTriage(result);
    setTriageLoading(false);
  };

  const applyTriage = async () => {
    if (!id || !issue || !triage) return;
    const { data } = await updateIssue(id, { type: triage.type, priority: triage.priority });
    if (data) {
      setIssue({ ...issue, ...data });
      success('Triage applied');
    }
    setTriage(null);
  };

  const handleSmartReply = async () => {
    if (!issue || replyLoading) return;
    setReplyLoading(true);
    const text = await aiSmartReply(issue, comments);
    if (text) setNewComment(text);
    else showErr('Could not draft a reply');
    setReplyLoading(false);
  };

  const loadData = async () => {
    if (!id) return;
    const [issueRes, commentsRes] = await Promise.all([getIssue(id), getComments(id)]);
    setIssue(issueRes.data);
    setComments(commentsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, [id]);

  const handleStatusChange = async (status: string) => {
    if (!id || !issue) return;
    const { data } = await updateIssue(id, { status });
    if (data) {
      setIssue({ ...issue, ...data });
      success(`Status: ${status.replace('_', ' ')}`);
    }
  };

  const handlePriorityChange = async (priority: string) => {
    if (!id || !issue) return;
    const { data } = await updateIssue(id, { priority });
    if (data) setIssue({ ...issue, ...data });
  };

  const handleAssign = async () => {
    if (!id || !issue || !user) return;
    const newAssignee = issue.assignee_id === user.id ? null : user.id;
    const { data } = await updateIssue(id, { assignee_id: newAssignee });
    if (data) {
      setIssue({ ...issue, ...data });
      success(newAssignee ? 'Assigned to you' : 'Unassigned');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user || !newComment.trim()) return;
    setCommenting(true);
    const { data } = await createComment({ issue_id: id, user_id: user.id, content: newComment.trim() });
    if (data) {
      setComments([...comments, data]);
      setNewComment('');
    }
    setCommenting(false);
  };

  const saveTitle = async () => {
    if (!id || !issue || !titleDraft.trim() || titleDraft === issue.title) {
      setEditingTitle(false);
      return;
    }
    const { data } = await updateIssue(id, { title: titleDraft.trim() });
    if (data) {
      setIssue({ ...issue, ...data });
      success('Title updated');
    }
    setEditingTitle(false);
  };

  const saveDesc = async () => {
    if (!id || !issue) return;
    const { data } = await updateIssue(id, { description: descDraft });
    if (data) {
      setIssue({ ...issue, ...data });
      success('Description updated');
    }
    setEditingDesc(false);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="spinner spinner-lg" />
      </div>
    );
  }
  if (!issue) {
    return <div className="text-center py-12 text-[var(--text-muted)]">Issue not found</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <Link
        to={`/projects/${issue.project_id}`}
        className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors animate-fade-in-up"
      >
        <ArrowLeft size={14} /> Back to {issue.projects?.name || 'Project'}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-4">
          <div className="glass-card p-5 animate-fade-in-up stagger-1">
            <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)] mb-3">
              <span className="font-mono px-2 py-0.5 rounded-md bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]">
                {issue.projects?.key}-{issue.issue_number}
              </span>
              <span>·</span>
              <span>Created {new Date(issue.created_at).toLocaleDateString()}</span>
              <span>·</span>
              <span>Updated {new Date(issue.updated_at).toLocaleDateString()}</span>
            </div>

            {editingTitle ? (
              <input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={saveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTitle();
                  if (e.key === 'Escape') setEditingTitle(false);
                }}
                className="w-full glow-input px-3 py-2 text-lg font-bold"
              />
            ) : (
              <h1
                onClick={() => { setTitleDraft(issue.title); setEditingTitle(true); }}
                className="text-lg font-bold text-[var(--text-primary)] cursor-text hover:bg-white/[0.03] -mx-2 px-2 py-1 rounded transition"
                title="Click to edit"
              >
                {issue.title}
              </h1>
            )}

            <div className="mt-4">
              {editingDesc ? (
                <div>
                  <textarea
                    autoFocus
                    value={descDraft}
                    onChange={(e) => setDescDraft(e.target.value)}
                    rows={6}
                    className="w-full glow-input px-3 py-2 text-sm resize-none"
                  />
                  <div className="flex gap-2 mt-2">
                    <button onClick={saveDesc} className="px-3 py-1.5 btn-vibrant text-xs font-medium">Save</button>
                    <button onClick={() => setEditingDesc(false)} className="px-3 py-1.5 btn-ghost text-xs">Cancel</button>
                  </div>
                </div>
              ) : issue.description ? (
                <div
                  onClick={() => { setDescDraft(issue.description); setEditingDesc(true); }}
                  className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap cursor-text hover:bg-white/[0.02] -mx-2 px-2 py-1 rounded transition"
                  title="Click to edit"
                >
                  {issue.description}
                </div>
              ) : (
                <button
                  onClick={() => { setDescDraft(''); setEditingDesc(true); }}
                  className="text-xs text-[var(--text-muted)] italic hover:text-[var(--accent-primary)] transition"
                >
                  + Add a description
                </button>
              )}
            </div>

            {/* AI toolbar */}
            <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <button
                  onClick={handleAiSummarize}
                  disabled={aiLoading}
                  className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 transition disabled:opacity-50"
                >
                  <Wand2 size={12} className={aiLoading ? 'animate-pulse' : ''} />
                  {aiLoading ? 'Summarizing…' : 'Summarize'}
                </button>
                <button
                  onClick={handleTriage}
                  disabled={triageLoading}
                  className="flex items-center gap-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 transition disabled:opacity-50"
                >
                  <Target size={12} className={triageLoading ? 'animate-spin' : ''} />
                  {triageLoading ? 'Analyzing…' : 'Auto-Triage'}
                </button>
                <AIAcceptanceCriteria issue={issue} onApplied={(d) => setIssue({ ...issue, description: d })} />
                <AISubtasks issue={issue} reporterId={user?.id || ''} onCreated={() => {}} />
              </div>

              {aiSummary && (
                <div className="ai-surface p-4">
                  <div className="relative flex items-center gap-2 mb-2">
                    <Sparkles size={11} className="text-[var(--accent-primary)]" />
                    <p className="text-[10px] font-semibold text-[var(--accent-primary)] uppercase tracking-wider">AI Summary</p>
                    <button onClick={handleAiSummarize} disabled={aiLoading} className="ml-auto text-[10px] text-[var(--text-muted)] hover:text-[var(--accent-primary)]">
                      regenerate
                    </button>
                  </div>
                  <p className="relative text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">{aiSummary}</p>
                </div>
              )}

              {triage && (
                <div
                  className="rounded-xl p-4 border"
                  style={{ background: 'linear-gradient(145deg, rgba(34,211,238,0.08), rgba(139,122,255,0.04), rgba(20,20,44,0.6))', borderColor: 'rgba(34,211,238,0.25)' }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Target size={11} className="text-[var(--accent-cyan)]" />
                    <p className="text-[10px] font-semibold text-[var(--accent-cyan)] uppercase tracking-wider">AI Triage</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-2 text-xs">
                    <span className="text-[var(--text-muted)]">type:</span>
                    <span className="font-mono text-[var(--text-primary)]">{issue.type}</span>
                    <span className="text-[var(--text-muted)]">→</span>
                    <span className="font-mono font-bold text-[var(--accent-cyan)]">{triage.type}</span>
                    <span className="text-[var(--border-subtle)] mx-1">·</span>
                    <span className="text-[var(--text-muted)]">priority:</span>
                    <span className="font-mono text-[var(--text-primary)]">{issue.priority}</span>
                    <span className="text-[var(--text-muted)]">→</span>
                    <span className="font-mono font-bold text-[var(--accent-cyan)]">{triage.priority}</span>
                  </div>
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed mb-3">{triage.rationale}</p>
                  <div className="flex gap-2">
                    <button
                      onClick={applyTriage}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition"
                    >
                      <Check size={11} /> Apply
                    </button>
                    <button
                      onClick={() => setTriage(null)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:bg-white/5 transition"
                    >
                      <XIcon size={11} /> Dismiss
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Test cases */}
          <div className="animate-fade-in-up stagger-2">
            <IssueTestCases issue={issue} reporterId={user?.id || ''} />
          </div>

          {/* Comments */}
          <div className="glass-card animate-fade-in-up stagger-2">
            <div className="p-3.5 border-b border-[var(--border-subtle)]">
              <h2 className="font-semibold text-[var(--text-primary)] text-sm">Comments ({comments.length})</h2>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {comments.length === 0 && (
                <p className="p-5 text-xs text-[var(--text-muted)] text-center">No comments yet. Start the conversation!</p>
              )}
              {comments.map((comment) => (
                <div key={comment.id} className="p-4">
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-500/20 to-cyan-500/20 flex items-center justify-center border border-violet-500/20">
                      <span className="text-[10px] font-bold text-[var(--accent-primary)]">
                        {comment.user_id === user?.id ? 'Y' : 'U'}
                      </span>
                    </div>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {comment.user_id === user?.id ? 'You' : comment.user_id.slice(0, 8)} · {new Date(comment.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap ml-8 leading-relaxed">{comment.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleAddComment} className="p-3.5 border-t border-[var(--border-subtle)]">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Add a comment…"
                  className="flex-1 glow-input px-4 py-2.5 text-sm"
                />
                <button
                  type="button"
                  onClick={handleSmartReply}
                  disabled={replyLoading}
                  title="AI smart reply"
                  className="px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] text-[var(--accent-primary)] hover:border-[var(--border-glow)] hover:bg-white/[0.03] transition disabled:opacity-40"
                >
                  <Sparkles size={16} className={replyLoading ? 'animate-pulse' : ''} />
                </button>
                <AIToneMenu text={newComment} onRewritten={setNewComment} />
                <button
                  type="submit"
                  disabled={commenting || !newComment.trim()}
                  className="px-3.5 py-2.5 btn-vibrant rounded-xl disabled:opacity-30"
                >
                  <Send size={15} />
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="glass-card p-4 space-y-4 animate-fade-in-up stagger-3">
            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Status</label>
              <select
                value={issue.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full styled-select px-3 py-2 text-sm"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Priority</label>
              <select
                value={issue.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="w-full styled-select px-3 py-2 text-sm"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Type</label>
              <TypeBadge value={issue.type} />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">Assignee</label>
              <button
                onClick={handleAssign}
                className="w-full text-left px-3 py-1.5 border border-[var(--border-subtle)] rounded-lg text-xs text-[var(--text-secondary)] hover:border-[var(--border-glow)] hover:bg-white/[0.02] transition-all duration-200"
              >
                {issue.assignee_id
                  ? issue.assignee_id === user?.id
                    ? '✓ Assigned to you · click to unassign'
                    : `Assigned: ${issue.assignee_id.slice(0, 8)}…`
                  : '+ Unassigned · assign to me'}
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[var(--text-muted)] mb-1.5 uppercase tracking-wider">AI Effort estimate</label>
              <AIEffortBadge issue={issue} />
            </div>
          </div>

          {/* Similar issues */}
          <div className="animate-fade-in-up stagger-4">
            <AISimilarIssues current={issue} />
          </div>
        </div>
      </div>
    </div>
  );
}
