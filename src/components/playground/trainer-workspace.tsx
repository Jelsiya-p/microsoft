"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { Loader2, MessageSquareWarning, UploadCloud } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useDraft } from "@/hooks/use-draft";
import { useWorkflow } from "@/hooks/use-workflow";
import { diffConfigurations } from "@/lib/config-diff";
import { toolForScenario } from "@/lib/simulation-engine";
import { cn, createId } from "@/lib/utils";
import { suggestedInstruction } from "@/mock-data/configurations";
import { SCENARIOS } from "@/mock-data/scenarios";
import { configurationService } from "@/services";
import type { AgentConfiguration, AgentTool, SimulationRun } from "@/types";
import { ResponseComparison } from "./response-comparison";
import { GeneralEditor, ToolEditor } from "./tool-editor";
import { GENERAL_ID, ToolList } from "./tool-list";
import { TrainerChat, type TrainerChatHandle } from "./trainer-chat";

export function TrainerWorkspace({ ticketId }: { ticketId: string | null }) {
  const toast = useToast();
  const { state, failedEntries, getTicket } = useWorkflow();
  const { draft, activeConfiguration, update } = useDraft();
  const chatRef = useRef<TrainerChatHandle>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [comparison, setComparison] = useState<SimulationRun | null>(null);

  const ticket = ticketId ? getTicket(ticketId) : null;
  const evaluation = failedEntries.find((f) => f.ticket.ticketId === ticketId)?.evaluation ?? null;

  const base = useMemo(
    () => state.configurations.find((c) => c.version === draft?.basedOnVersion) ?? activeConfiguration,
    [state.configurations, draft?.basedOnVersion, activeConfiguration],
  );
  const changes = useMemo(() => (draft ? diffConfigurations(base, draft) : []), [base, draft]);
  const editedIds = useMemo(() => new Set(changes.filter((c) => c.toolId).map((c) => c.toolId!)), [changes]);
  const generalEdited = changes.some((c) => c.area !== "Tool");

  const onTicketRun = useCallback(() => {
    if (evaluation) void configurationService.linkEvaluation(evaluation.evaluationId);
  }, [evaluation]);

  if (!draft) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-sm text-neutral-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Preparing revision…
      </div>
    );
  }

  const ticketTool = ticket ? toolForScenario(draft, ticket.scenarioId) : null;
  const currentId = selectedId ?? ticketTool?.toolId ?? draft.tools[0]?.toolId ?? GENERAL_ID;
  const tool = draft.tools.find((t) => t.toolId === currentId) ?? null;

  const updateTool = (toolId: string, mutator: (t: AgentTool) => AgentTool) =>
    update((d: AgentConfiguration) => ({
      ...d,
      tools: d.tools.map((t) => (t.toolId === toolId ? { ...mutator(t), updatedAt: new Date().toISOString() } : t)),
    }));

  const addTool = () => {
    const service = tool?.azureService ?? "Azure App Service";
    const scenario = SCENARIOS.find((s) => s.azureService === service) ?? SCENARIOS[0];
    const created: AgentTool = {
      toolId: createId("tool"),
      name: "new_tool",
      azureService: scenario.azureService,
      intent: "Troubleshooting",
      scenarioId: scenario.scenarioId,
      status: "draft",
      description: "",
      questions: [],
      keywords: [],
      instructions: [],
      actionLinkIds: [],
      updatedAt: new Date().toISOString(),
    };
    update((d) => ({ ...d, tools: [...d.tools, created] }));
    setSelectedId(created.toolId);
  };

  const deleteTool = (t: AgentTool) => {
    if (!window.confirm(`Delete ${t.name} from this revision?`)) return;
    update((d) => ({ ...d, tools: d.tools.filter((x) => x.toolId !== t.toolId) }));
    setSelectedId(null);
  };

  const resetTool = (t: AgentTool) => {
    const original = base.tools.find((x) => x.toolId === t.toolId);
    if (original) update((d) => ({ ...d, tools: d.tools.map((x) => (x.toolId === t.toolId ? structuredClone(original) : x)) }));
  };

  const suggestionApplied = Boolean(evaluation && ticketTool?.instructions.some((i) => i.origin?.evaluationId === evaluation.evaluationId));
  const applySuggestion = () => {
    if (!ticket || !evaluation || !ticketTool) return;
    updateTool(ticketTool.toolId, (t) => ({
      ...t,
      instructions: [
        ...t.instructions,
        { instructionId: createId("ins"), text: suggestedInstruction(evaluation.failureReason, evaluation.feedback), origin: { ticketId: ticket.ticketId, evaluationId: evaluation.evaluationId } },
      ],
    }));
    void configurationService.linkEvaluation(evaluation.evaluationId);
    setSelectedId(ticketTool.toolId);
    toast({ tone: "success", title: "Instruction added", description: `Added to ${ticketTool.name} from ${ticket.ticketId} feedback.` });
  };

  const toolsEdited = editedIds.size;
  const subtitle = changes.length
    ? `${toolsEdited} ${toolsEdited === 1 ? "tool" : "tools"} edited${generalEdited ? " · agent instructions edited" : ""}`
    : "0 tools edited";

  return (
    <div className="grid h-[calc(100vh-3.5rem)] grid-cols-[minmax(0,1fr)_400px] gap-4 bg-canvas p-4">
      <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-14px_rgb(0_69_120/0.16)]">
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-5 py-3">
          <div>
            <h1 className="text-[15px] font-semibold text-neutral-900">Agent revision v{draft.version}</h1>
            <p className="text-xs text-neutral-500">
              {subtitle} · based on v{draft.basedOnVersion}
            </p>
          </div>
          <Link
            href={`/trainer/validate/${ticket?.ticketId ?? "sandbox"}`}
            aria-disabled={!changes.length}
            tabIndex={changes.length ? undefined : -1}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors",
              changes.length ? "bg-brand-500 text-white shadow-[0_6px_16px_-6px_rgb(0_120_212/0.6)] hover:bg-brand-600" : "pointer-events-none bg-neutral-100 text-neutral-400",
            )}
          >
            <UploadCloud className="h-4 w-4" /> Publish changes
          </Link>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)]">
          <ToolList
            tools={draft.tools}
            selectedId={currentId}
            editedIds={editedIds}
            generalEdited={generalEdited}
            ticketToolId={ticketTool?.toolId}
            onSelect={setSelectedId}
            onAdd={addTool}
          />
          <div className="min-h-0 overflow-y-auto">
            {tool ? (
              <ToolEditor
                key={tool.toolId}
                tool={tool}
                baseTool={base.tools.find((t) => t.toolId === tool.toolId)}
                config={draft}
                onChange={(m) => updateTool(tool.toolId, m)}
                onDelete={() => deleteTool(tool)}
                onReset={() => resetTool(tool)}
                onSimulate={(q) => chatRef.current?.simulate(q)}
              />
            ) : (
              <GeneralEditor config={draft} onChange={update} />
            )}
          </div>
        </div>
      </div>

      <div className="min-h-0 overflow-hidden rounded-xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-14px_rgb(0_69_120/0.16)]">
        <TrainerChat
          ref={chatRef}
          ticket={ticket}
          evaluation={evaluation}
          tickets={state.tickets}
          failedEntries={failedEntries}
          draftVersion={draft.version}
          suggestionApplied={suggestionApplied}
          onApplySuggestion={applySuggestion}
          onTicketRun={onTicketRun}
          onCompare={setComparison}
        />
      </div>

      {ticket && comparison && (
        <Modal open onClose={() => setComparison(null)} size="xl" title={`Compare responses · ${ticket.ticketId}`} description="The response that was reviewed versus the response from the draft revision.">
          <ResponseComparison
            before={ticket.aiResponse}
            after={comparison.response}
            beforeLabel={`Before · v${ticket.aiResponse.trace?.configurationVersion}${evaluation ? " (failed)" : ""}`}
            afterLabel={`After · draft v${comparison.configurationVersion}`}
          />
          {evaluation && (
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-900">
              <MessageSquareWarning className="mr-1 inline h-3.5 w-3.5" /> Supervisor feedback: “{evaluation.feedback}”
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
