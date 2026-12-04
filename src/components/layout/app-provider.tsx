"use client";

import { useEffect, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { ToastProvider } from "@/components/ui/toast";
import { useHydrated } from "@/hooks/use-app-state";
import { mockRepository } from "@/services";

export function AppProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  useEffect(() => {
    mockRepository.hydrate();
  }, []);
  return (
    <ToastProvider>
      {hydrated ? (
        children
      ) : (
        <div className="flex h-64 items-center justify-center gap-2 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace…
        </div>
      )}
    </ToastProvider>
  );
}
