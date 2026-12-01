import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

// Toast for the new site pages. Mounted once at the app root (see App.tsx).

const ToastCtx = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  const t = useRef<number>();
  const show = useCallback((m: string) => {
    setMsg(m);
    setOn(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOn(false), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'fixed', left: '50%', bottom: 'calc(24px + env(safe-area-inset-bottom,0px))',
          transform: `translateX(-50%) translateY(${on ? 0 : 20}px)`, opacity: on ? 1 : 0, transition: '.3s',
          background: '#f6eff2', color: '#120b0e', padding: '12px 20px', borderRadius: 999, fontSize: 14, fontFamily: 'Inter, system-ui, sans-serif',
          fontWeight: 500, zIndex: 120, pointerEvents: 'none', maxWidth: 'calc(100% - 32px)',
        }}
      >
        {msg}
      </div>
    </ToastCtx.Provider>
  );
}

