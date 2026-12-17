"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { classNames } from "@/lib/safety";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface ToastContextValue {
  notify: (toast: { kind?: ToastKind; title: string; message?: string }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast deve ser usado dentro de <ToastProvider>");
  return ctx;
}

const KIND_STYLE: Record<
  ToastKind,
  { icon: typeof CheckCircle2; ring: string; iconColor: string }
> = {
  success: {
    icon: CheckCircle2,
    ring: "border-emerald-400/30",
    iconColor: "text-emerald-300",
  },
  error: {
    icon: XCircle,
    ring: "border-rose-500/40",
    iconColor: "text-rose-300",
  },
  info: {
    icon: Info,
    ring: "border-sky-400/30",
    iconColor: "text-sky-300",
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback<ToastContextValue["notify"]>(
    ({ kind = "success", title, message }) => {
      idRef.current += 1;
      const id = idRef.current;
      setToasts((prev) => [...prev.slice(-3), { id, kind, title, message }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-3 top-3 z-[120] flex flex-col items-end gap-2 print:hidden sm:inset-x-auto sm:right-5 sm:top-5 sm:w-[380px]"
      >
        {toasts.map((t) => {
          const style = KIND_STYLE[t.kind];
          const Icon = style.icon;
          return (
            <div
              key={t.id}
              className={classNames(
                "pointer-events-auto flex w-full items-start gap-3 rounded-xl border bg-night-800/95 p-3.5 shadow-card backdrop-blur-xl animate-toast-in",
                style.ring,
              )}
            >
              <Icon className={classNames("mt-0.5 h-5 w-5 shrink-0", style.iconColor)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug text-white">{t.title}</p>
                {t.message ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{t.message}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Fechar notificação"
                className="rounded-md p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
