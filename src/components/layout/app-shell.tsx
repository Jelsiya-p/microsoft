"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { FlaskConical, RotateCcw, ShieldCheck, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { useClickOutside } from "@/hooks/use-click-outside";
import { useWorkflow } from "@/hooks/use-workflow";
import { appConfig } from "@/lib/config";
import { cn } from "@/lib/utils";
import { mockRepository } from "@/services";

const WORKSPACES = [
  { href: "/supervisor", label: "AI Supervisor", icon: ShieldCheck },
  { href: "/trainer", label: "AI Trainer", icon: FlaskConical },
];

function WorkspaceToggle() {
  const pathname = usePathname();
  const { failedEntries } = useWorkflow();
  const awaitingTrainer = failedEntries.filter((f) => f.awaitingTrainer).length;
  return (
    <nav aria-label="Workspace" className="flex items-center rounded-full bg-white/10 p-1 ring-1 ring-white/15">
      {WORKSPACES.map((w) => {
        const active = pathname.startsWith(w.href);
        return (
          <Link
            key={w.href}
            href={w.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all",
              active ? "bg-white text-brand-800 shadow-sm" : "text-white/75 hover:text-white",
            )}
          >
            <w.icon className="h-4 w-4" />
            {w.label}
            {w.href === "/trainer" && awaitingTrainer > 0 && (
              <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{awaitingTrainer}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function UserMenu() {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initials = appConfig.reviewerName.split(" ").map((p) => p[0]).join("").slice(0, 2);

  useClickOutside(ref, open, useCallback(() => setOpen(false), []));

  const resetDemo = () => {
    setOpen(false);
    if (!window.confirm("Reset all demo data? Evaluations, drafts and configuration versions will be cleared.")) return;
    mockRepository.reset();
    toast({ tone: "info", title: "Demo data reset", description: "The mock environment has been restored to its initial state." });
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[11px] font-bold text-brand-800 ring-2 ring-white/20 hover:ring-white/40"
      >
        {initials}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-lg border border-neutral-200 bg-white text-neutral-800 shadow-xl">
          <div className="px-4 py-3">
            <p className="text-sm font-semibold">{appConfig.reviewerName}</p>
            <p className="text-xs text-neutral-500">{appConfig.environmentName}</p>
          </div>
          <button type="button" role="menuitem" onClick={resetDemo} className="flex w-full items-center gap-2 border-t border-neutral-100 px-4 py-2.5 text-left text-sm hover:bg-neutral-50">
            <RotateCcw className="h-4 w-4 text-neutral-500" /> Reset demo data
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The workspace toggle is hidden while a ticket is open for review.
  const showToggle = !pathname.startsWith("/supervisor/ticket/");
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 h-14 bg-brand-800 text-white shadow-[0_1px_0_rgb(255_255_255/0.06),0_4px_16px_-8px_rgb(0_0_0/0.4)]">
        <div className="grid h-full grid-cols-[1fr_auto_1fr] items-center px-5">
          <Link href="/supervisor" className="flex items-center gap-2.5 justify-self-start">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 shadow-inner">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Azure Support Intelligence</span>
          </Link>
          {showToggle ? <WorkspaceToggle /> : <span />}
          <div className="flex items-center gap-3 justify-self-end">
            <UserMenu />
          </div>
        </div>
      </header>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
