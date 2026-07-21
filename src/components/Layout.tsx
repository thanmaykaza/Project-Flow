import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { UserButton } from '../lib/auth';
import { LayoutDashboard, FolderKanban, ListTodo, Bot, Menu, X, Sparkles, Search, Plus, Keyboard, BarChart3 } from 'lucide-react';
import AIChatPanel from './AIChatPanel';
import CommandPalette from './CommandPalette';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, hint: 'g d' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, hint: 'g a' },
  { to: '/projects', label: 'Projects', icon: FolderKanban, hint: 'g p' },
  { to: '/my-issues', label: 'My Issues', icon: ListTodo, hint: 'g i' },
];

const SHORTCUTS = [
  { keys: '⌘K', label: 'Open command palette' },
  { keys: 'G then D', label: 'Go to Dashboard' },
  { keys: 'G then A', label: 'Go to Analytics' },
  { keys: 'G then P', label: 'Go to Projects' },
  { keys: 'G then I', label: 'Go to My Issues' },
  { keys: 'C', label: 'Create new project' },
  { keys: '/', label: 'Focus quick search' },
  { keys: 'A', label: 'Toggle AI Assistant' },
  { keys: '?', label: 'Show shortcuts' },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const gPressedAt = useRef<number>(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((p) => !p);
        return;
      }
      if (inField) return;
      if (e.key === '?') { e.preventDefault(); setHelpOpen(true); return; }
      if (e.key === '/') { e.preventDefault(); setPaletteOpen(true); return; }

      // Chord (g + ...) takes priority over single-key shortcuts
      if (Date.now() - gPressedAt.current < 900) {
        const k = e.key.toLowerCase();
        if (k === 'd') { e.preventDefault(); navigate('/'); gPressedAt.current = 0; return; }
        if (k === 'a') { e.preventDefault(); navigate('/analytics'); gPressedAt.current = 0; return; }
        if (k === 'p') { e.preventDefault(); navigate('/projects'); gPressedAt.current = 0; return; }
        if (k === 'i') { e.preventDefault(); navigate('/my-issues'); gPressedAt.current = 0; return; }
        gPressedAt.current = 0;
      }

      if (e.key.toLowerCase() === 'a') { e.preventDefault(); setChatOpen((c) => !c); return; }
      if (e.key.toLowerCase() === 'c') { e.preventDefault(); navigate('/projects/new'); return; }
      if (e.key.toLowerCase() === 'g') {
        gPressedAt.current = Date.now();
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-[var(--bg-deep)]">
      {/* Background ambient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-violet-600/[0.05] rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-cyan-600/[0.04] rounded-full blur-[100px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-fuchsia-600/[0.025] rounded-full blur-[100px]" />
      </div>

      {/* Mobile header */}
      <div className="lg:hidden flex items-center justify-between bg-[var(--bg-card-solid)] border-b border-[var(--border-subtle)] px-4 py-3 relative z-10">
        <button onClick={() => setSidebarOpen(true)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
          <Menu size={22} />
        </button>
        <h1 className="text-base font-bold gradient-text tracking-tight">ProjectFlow</h1>
        <UserButton />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <div className="fixed left-0 top-0 h-full w-72 bg-[var(--bg-card-solid)] shadow-2xl z-50 animate-slide-in-panel">
            <div className="flex items-center justify-between p-5 border-b border-[var(--border-subtle)]">
              <h1 className="text-lg font-bold gradient-text">ProjectFlow</h1>
              <button onClick={() => setSidebarOpen(false)} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors">
                <X size={20} />
              </button>
            </div>
            <nav className="p-4 space-y-1">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                      active ? 'nav-active' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04]'
                    }`}
                  >
                    <item.icon size={18} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <div className="flex relative z-10">
        {/* Desktop sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:min-h-screen bg-[var(--bg-card-solid)] border-r border-[var(--border-subtle)] sticky top-0">
          <div className="p-5 border-b border-[var(--border-subtle)]">
            <Link to="/" className="block">
              <h1 className="text-lg font-bold gradient-text tracking-tight">ProjectFlow</h1>
              <p className="text-[10px] text-[var(--text-muted)] mt-0.5 tracking-[0.18em] uppercase">AI Issue Tracker</p>
            </Link>
          </div>
          <nav className="flex-1 p-3 space-y-0.5">
            {navItems.map((item) => {
              const active = location.pathname === item.to ||
                (item.to !== '/' && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 ${
                    active ? 'nav-active' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04]'
                  }`}
                >
                  <item.icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                  <span className="flex-1">{item.label}</span>
                  <kbd className="opacity-50">{item.hint}</kbd>
                </Link>
              );
            })}
            <Link
              to="/projects/new"
              className="flex items-center gap-3 px-3 py-2 mt-2 rounded-lg text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/[0.04] transition border-t border-[var(--border-subtle)] pt-3"
            >
              <Plus size={16} />
              <span className="flex-1">New Project</span>
              <kbd>c</kbd>
            </Link>
          </nav>
          <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
            <UserButton />
            <button
              onClick={() => setHelpOpen(true)}
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-white/[0.04] transition"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard size={14} />
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          <div className="hidden lg:flex items-center justify-end gap-2 px-6 py-3 bg-[var(--bg-card-solid)]/60 backdrop-blur-md border-b border-[var(--border-subtle)] sticky top-0 z-20">
            <button
              onClick={() => setPaletteOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 text-xs text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded-lg hover:border-[var(--border-glow)] hover:text-[var(--text-primary)] transition"
            >
              <Search size={13} />
              <span>Quick search</span>
              <kbd className="ml-1">⌘K</kbd>
            </button>
            <button
              onClick={() => setChatOpen(!chatOpen)}
              className="flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium btn-vibrant"
            >
              <Sparkles size={13} />
              AI Assistant
              <kbd className="bg-white/15 border-white/20 text-white/80 ml-0.5">a</kbd>
            </button>
          </div>
          <div className="p-5 lg:p-6">{children}</div>
        </main>
      </div>

      {/* Floating AI button on mobile */}
      <button
        onClick={() => setChatOpen(!chatOpen)}
        className="lg:hidden fixed bottom-5 right-5 w-13 h-13 btn-vibrant rounded-full shadow-lg flex items-center justify-center z-40"
        style={{ animation: 'pulseGlow 3s ease-in-out infinite', width: 52, height: 52 }}
      >
        <Bot size={22} />
      </button>

      <AIChatPanel isOpen={chatOpen} onClose={() => setChatOpen(false)} />
      <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {/* Keyboard shortcuts overlay */}
      {helpOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setHelpOpen(false)} />
          <div className="relative w-full max-w-md glass-card p-5 animate-fade-in-up">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Keyboard size={15} className="text-[var(--accent-primary)]" />
                <h3 className="font-semibold text-sm text-[var(--text-primary)]">Keyboard shortcuts</h3>
              </div>
              <button onClick={() => setHelpOpen(false)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
                <X size={16} />
              </button>
            </div>
            <ul className="space-y-2">
              {SHORTCUTS.map((s) => (
                <li key={s.keys} className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">{s.label}</span>
                  <kbd>{s.keys}</kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
