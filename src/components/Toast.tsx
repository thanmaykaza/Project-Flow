import { createContext, useCallback, useContext, useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; message: string }

interface ToastCtx {
  toast: (kind: ToastKind, message: string) => void;
  success: (m: string) => void;
  error: (m: string) => void;
  info: (m: string) => void;
}

const Ctx = createContext<ToastCtx>({
  toast: () => {},
  success: () => {},
  error: () => {},
  info: () => {},
});

export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((kind: ToastKind, message: string) => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, kind, message }]);
    setTimeout(() => remove(id), 3500);
  }, [remove]);

  const value: ToastCtx = {
    toast,
    success: (m) => toast('success', m),
    error: (m) => toast('error', m),
    info: (m) => toast('info', m),
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {items.map((t) => (
          <ToastBubble key={t.id} item={t} onDismiss={() => remove(t.id)} />
        ))}
      </div>
    </Ctx.Provider>
  );
}

function ToastBubble({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(true); }, []);
  const Icon = item.kind === 'success' ? CheckCircle2 : item.kind === 'error' ? XCircle : Info;
  const color =
    item.kind === 'success' ? 'var(--accent-emerald)'
    : item.kind === 'error' ? 'var(--accent-rose)'
    : 'var(--accent-primary)';

  return (
    <div
      className={`toast toast-${item.kind} animate-slide-in-up ${visible ? '' : 'opacity-0'}`}
    >
      <Icon size={16} style={{ color }} />
      <span className="flex-1">{item.message}</span>
      <button onClick={onDismiss} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]">
        <X size={14} />
      </button>
    </div>
  );
}
