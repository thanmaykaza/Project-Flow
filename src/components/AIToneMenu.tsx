import { useState, useRef, useEffect } from 'react';
import { Wand2 } from 'lucide-react';
import { aiRewriteTone } from '../lib/api';
import { useToast } from './Toast';

interface Props {
  text: string;
  onRewritten: (newText: string) => void;
  disabled?: boolean;
}

const TONES: Array<{ key: 'concise' | 'friendly' | 'direct' | 'formal'; label: string }> = [
  { key: 'concise', label: 'Concise' },
  { key: 'friendly', label: 'Friendly' },
  { key: 'direct', label: 'Direct' },
  { key: 'formal', label: 'Formal' },
];

export default function AIToneMenu({ text, onRewritten, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [busyTone, setBusyTone] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const { error } = useToast();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const apply = async (tone: 'concise' | 'friendly' | 'direct' | 'formal') => {
    if (!text.trim()) {
      error('Type something first');
      return;
    }
    setBusyTone(tone);
    const result = await aiRewriteTone(text, tone);
    if (result) onRewritten(result);
    else error('Rewrite failed');
    setBusyTone(null);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled || !text.trim()}
        title="AI rewrite tone"
        className="px-3 py-2.5 rounded-xl border border-[var(--border-subtle)] text-[var(--accent-primary)] hover:border-[var(--border-glow)] hover:bg-white/[0.03] transition disabled:opacity-40"
      >
        <Wand2 size={16} className={busyTone ? 'animate-pulse' : ''} />
      </button>
      {open && (
        <div className="absolute bottom-full mb-2 right-0 w-40 glass-card p-1 z-50 animate-fade-in-up">
          <p className="px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Rewrite as…</p>
          {TONES.map((t) => (
            <button
              key={t.key}
              onClick={() => apply(t.key)}
              disabled={!!busyTone}
              className="w-full text-left px-2 py-1.5 text-xs rounded-md hover:bg-white/[0.04] transition flex items-center justify-between text-[var(--text-primary)]"
            >
              <span>{t.label}</span>
              {busyTone === t.key && <span className="spinner" style={{ width: 11, height: 11, borderWidth: 1.5 }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
