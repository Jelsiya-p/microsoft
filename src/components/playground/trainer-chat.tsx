"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Columns2, Lightbulb, MessagesSquare, Pencil, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { ResponseContent } from "@/components/ticket-review/response-content";
import { SelfServiceActions } from "@/components/ticket-review/message-cards";
import { TraceSummary } from "@/components/ticket-review/trace-summary";
import { useClickOutside } from "@/hooks/use-click-outside";
import type { FailedTicketEntry } from "@/lib/ticket-queries";
import { cn } from "@/lib/utils";
import { simulationService } from "@/services";
import type { AIResponse, Evaluation, SimulationRun, SupportTicket } from "@/types";

export interface TrainerChatHandle {
  simulate: (text: string) => void;
}

type Message = { id: string; role: "user"; text: string } | { id: string; role: "agent"; run: SimulationRun };

function AgentBubble({ response, label, tone = "draft", collapsible = false, footer }: { response: AIResponse; label: string; tone?: "draft" | "previous"; collapsible?: boolean; footer?: React.ReactNode }) {
  const [expanded, setExpanded] = useState(!collapsible);
  const actions = response.actionLinks.filter((l) => l.destinationType !== "learn");
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white">
        <Sparkles className="h-3.5 w-3.5" />
      </span>
      <div className={cn("min-w-0 flex-1 rounded-lg rounded-tl-none border bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]", tone === "previous" ? "border-red-200" : "border-neutral-200")}>
        <p className="mb-2 flex items-center gap-2 text-[11px]">
          <span className="font-semibold text-neutral-800">Azure Support AI</span>
          <span className={cn("rounded px-1.5 py-0.5 font-semibold", tone === "previous" ? "bg-red-50 text-red-700" : "bg-brand-50 text-brand-700")}>{label}</span>
        </p>
        <div className={cn("relative text-[13px]", !expanded && "max-h-40 overflow-hidden")}>
          <div className="[&_p]:text-[13px] [&_li]:text-[13px]">
            <ResponseContent blocks={response.content} />
            {expanded && <SelfServiceActions links={actions} compact />}
          </div>
          {!expanded && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white" />}
        </div>
        {collapsible && (
          <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-1.5 text-xs font-semibold text-brand-600 hover:underline">
            {expanded ? "Show less" : "Show full response"}
          </button>
        )}
        {expanded && (
          <div className="mt-3">
            <TraceSummary response={response} />
          </div>
        )}
        {footer}
      </div>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[88%] whitespace-pre-line rounded-lg rounded-tr-none bg-brand-500 px-3 py-2 text-[13px] leading-relaxed text-white">{text}</p>
    </div>
  );
}

function TicketPicker({ ticket, tickets, failedEntries, onClose }: { ticket: SupportTicket | null; tickets: SupportTicket[]; failedEntries: FailedTicketEntry[]; onClose: () => void }) {
  const router = useRouter();
  const [value, setValue] = useState(ticket?.ticketId ?? "");
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, true, onClose);
  const open = (id: string) => {
    onClose();
    router.push(`/trainer/playground/${id}`);
  };
  const submit = () => {
    const match = tickets.find((t) => t.ticketId.toLowerCase() === value.trim().toLowerCase());
    if (match) open(match.ticketId);
    else setError("Ticket not found");
  };
  return (
    <div ref={ref} className="absolute left-0 top-full z-30 mt-1.5 w-80 rounded-lg border border-neutral-200 bg-white p-3 shadow-xl">
      <div className="flex gap-2">
        <input
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="e.g. AZ-QA-1024"
          aria-label="Ticket ID"
          className="h-8 min-w-0 flex-1 rounded-md border border-neutral-300 px-2.5 font-mono text-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
        <button type="button" onClick={submit} className="h-8 rounded-md bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600">
          Load
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
      {failedEntries.length > 0 && (
        <>
          <p className="mb-1 mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Failed tickets</p>
          <ul className="max-h-56 space-y-0.5 overflow-y-auto">
            {failedEntries.map((f) => (
              <li key={f.evaluation.evaluationId}>
                <button type="button" onClick={() => open(f.ticket.ticketId)} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-neutral-50">
                  <span className={cn("mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full", f.awaitingTrainer ? "bg-red-500" : "bg-neutral-300")} />
                  <span className="min-w-0">
                    <span className="block font-mono text-xs font-semibold text-neutral-800">{f.ticket.ticketId}</span>
                    <span className="block truncate text-xs text-neutral-500">{f.evaluation.failureReason}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {ticket && (
        <button type="button" onClick={() => { onClose(); router.push("/trainer"); }} className="mt-2 w-full border-t border-neutral-100 pt-2 text-left text-xs font-medium text-neutral-600 hover:text-neutral-900">
          Clear ticket
        </button>
      )}
    </div>
  );
}

export function TrainerChat({
  ref,
  ticket,
  evaluation,
  tickets,
  failedEntries,
  draftVersion,
  suggestionApplied,
  onApplySuggestion,
  onTicketRun,
  onCompare,
}: {
  ref?: Ref<TrainerChatHandle>;
  ticket: SupportTicket | null;
  evaluation: Evaluation | null;
  tickets: SupportTicket[];
  failedEntries: FailedTicketEntry[];
  draftVersion: string;
  suggestionApplied: boolean;
  onApplySuggestion: () => void;
  onTicketRun: (run: SimulationRun) => void;
  onCompare: (run: SimulationRun) => void;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the ticket context in view on load; follow the conversation once it starts.
  useEffect(() => {
    if (messages.length || loading) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const simulate = useCallback(
    async (text: string) => {
      const question = text.trim() || ticket?.question || "";
      if (!question || loading) return;
      setInput("");
      setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", text: question }]);
      setLoading(true);
      try {
        const run = await simulationService.run({ input: question, ticketId: ticket?.ticketId ?? null, target: "draft" });
        setMessages((m) => [...m, { id: run.runId, role: "agent", run }]);
        if (ticket && question.trim() === ticket.question.trim()) onTicketRun(run);
      } finally {
        setLoading(false);
      }
    },
    [ticket, loading, onTicketRun],
  );

  useImperativeHandle(ref, () => ({ simulate: (text: string) => void simulate(text) }), [simulate]);

  const isTicketRun = (run: SimulationRun) => ticket && run.ticketId === ticket.ticketId && run.input.trim() === ticket.question.trim();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-start justify-between gap-3 border-b border-neutral-200 px-4 py-3">
        <div className="relative">
          <h2 className="text-[15px] font-semibold text-neutral-900">Chat</h2>
          <button type="button" onClick={() => setPicking((p) => !p)} className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500 hover:text-brand-700">
            Ticket ID: <span className={cn("font-mono", ticket ? "font-semibold text-neutral-800" : "")}>{ticket?.ticketId ?? "none"}</span>
            <Pencil className="h-3 w-3" />
          </button>
          {picking && <TicketPicker ticket={ticket} tickets={tickets} failedEntries={failedEntries} onClose={() => setPicking(false)} />}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setMessages([])} title="Reset conversation" aria-label="Reset conversation" className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700">
            <RotateCcw className="h-4 w-4" />
          </button>
          {ticket && (
            <button type="button" onClick={() => router.push("/trainer")} title="Clear ticket" aria-label="Clear ticket" className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="m-3 min-h-0 flex-1 space-y-4 overflow-y-auto rounded-lg bg-neutral-50 p-3 ring-1 ring-inset ring-neutral-200/70">
        {!ticket && !messages.length && !loading && (
          <div className="flex h-full flex-col items-center justify-center px-8 text-center">
            <MessagesSquare className="h-9 w-9 text-neutral-300" strokeWidth={1.5} />
            <p className="mt-3 text-[13px] text-neutral-500">Enter a ticket ID or write a message to simulate AI ticket handling</p>
          </div>
        )}

        {ticket && (
          <>
            {evaluation && (
              <div className="rounded-lg border border-red-200 bg-white p-3 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                <p className="flex items-center gap-2 text-[11px]">
                  <span className="font-semibold uppercase tracking-[0.08em] text-red-700">Supervisor feedback</span>
                  <span className="rounded bg-red-50 px-1.5 py-0.5 font-semibold text-red-700">{evaluation.failureReason}</span>
                </p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-neutral-800">“{evaluation.feedback}”</p>
                <button
                  type="button"
                  onClick={onApplySuggestion}
                  disabled={suggestionApplied}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50 disabled:cursor-default disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-700"
                >
                  <Lightbulb className="h-3.5 w-3.5" /> {suggestionApplied ? "Suggested instruction applied" : "Apply suggested instruction"}
                </button>
              </div>
            )}
            <UserBubble text={ticket.question} />
            <AgentBubble response={ticket.aiResponse} label={`Previous · v${ticket.aiResponse.trace?.configurationVersion ?? "1.0"}${evaluation ? " · failed" : ""}`} tone="previous" collapsible />
          </>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <UserBubble key={m.id} text={m.text} />
          ) : (
            <AgentBubble
              key={m.id}
              response={m.run.response}
              label={`Simulated · draft v${m.run.configurationVersion}`}
              footer={
                isTicketRun(m.run) && (
                  <button type="button" onClick={() => onCompare(m.run)} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50">
                    <Columns2 className="h-3.5 w-3.5" /> Compare with previous
                  </button>
                )
              }
            />
          ),
        )}

        {loading && (
          <div className="flex items-center gap-2.5" role="status" aria-label="Simulating">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <span className="flex gap-1 rounded-lg bg-white px-3 py-2.5 ring-1 ring-neutral-200">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-500" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-500 [animation-delay:0.15s]" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand-500 [animation-delay:0.3s]" />
            </span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="px-3 pb-3">
        <div className="flex items-end gap-2 rounded-lg border border-neutral-300 bg-white p-1.5 pl-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void simulate(input);
              }
            }}
            placeholder={ticket ? `Type here, or simulate ${ticket.ticketId}…` : "Type here…"}
            aria-label="Message"
            className="max-h-32 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-[13px] placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void simulate(input)}
            disabled={loading || (!input.trim() && !ticket)}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-brand-500 px-3 text-xs font-semibold text-white hover:bg-brand-600 disabled:bg-neutral-200 disabled:text-neutral-400"
          >
            Simulate <Play className="h-3 w-3 fill-current" />
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[11px] text-neutral-400">Runs against draft v{draftVersion}.</p>
      </div>
    </div>
  );
}
