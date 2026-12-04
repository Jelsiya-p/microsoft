import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const WORKFLOW_STEPS = [
  "Supervisor",
  "Ticket review",
  "Pass / Fail",
  "Failure feedback",
  "Trainer playground",
  "Retest",
  "Approve & publish",
] as const;

export function WorkflowStepper({ current }: { current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-y-2 text-xs" aria-label="Workflow progress">
      {WORKFLOW_STEPS.map((label, i) => {
        const step = i + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li key={label} className="flex items-center">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium",
                active && "bg-brand-500 text-white",
                done && "text-brand-700",
                !active && !done && "text-neutral-400",
              )}
              aria-current={active ? "step" : undefined}
            >
              <span
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded-full text-[10px]",
                  active && "bg-white text-brand-600",
                  done && "bg-brand-100",
                  !active && !done && "border border-neutral-300",
                )}
              >
                {done ? <Check className="h-3 w-3" /> : step}
              </span>
              {label}
            </span>
            {step < WORKFLOW_STEPS.length && <span className="mx-1 h-px w-4 bg-neutral-300" />}
          </li>
        );
      })}
    </ol>
  );
}
