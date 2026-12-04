"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "info" | "danger";
interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

const ToastContext = createContext<(toast: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const push = useCallback(
    (toast: Omit<Toast, "id">) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { ...toast, id }]);
      setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );
  const icon = { success: CheckCircle2, info: Info, danger: XCircle };
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-96 flex-col gap-2" aria-live="polite">
        {toasts.map((t) => {
          const Icon = icon[t.tone];
          return (
            <div key={t.id} className="pointer-events-auto flex items-start gap-3 rounded-lg border border-neutral-200 bg-white p-3.5 shadow-lg">
              <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", t.tone === "success" && "text-emerald-600", t.tone === "info" && "text-brand-500", t.tone === "danger" && "text-red-600")} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-neutral-900">{t.title}</p>
                {t.description && <p className="mt-0.5 text-xs text-neutral-600">{t.description}</p>}
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="text-neutral-400 hover:text-neutral-600" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
