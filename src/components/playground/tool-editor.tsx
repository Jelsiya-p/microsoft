"use client";

import { useState } from "react";
import { ChevronDown, Pencil, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { KebabMenu } from "@/components/ui/kebab-menu";
import { ACTION_LINKS } from "@/mock-data/action-links";
import { INTENTS } from "@/mock-data/configurations";
import { SCENARIOS, SCENARIOS_BY_ID } from "@/mock-data/scenarios";
import { CAPABILITY_LABELS, resolveCapabilities } from "@/lib/simulation-engine";
import { cn, createId, relativeTime } from "@/lib/utils";
import type { AgentConfiguration, AgentTool, Intent, ToolStatus } from "@/types";
import { SectionCard } from "./section-card";

const fieldClass =
  "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-[13px] leading-relaxed text-neutral-800 placeholder:text-neutral-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20";

function PillSelect<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const current = options.find((o) => o.value === value)?.label ?? value;
  return (
    <label className="relative inline-flex h-7 cursor-pointer items-center rounded-md border border-neutral-300 bg-white pl-2.5 pr-7 text-xs shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:border-neutral-400">
      <span className="text-neutral-500">{label}:</span>
      <span className="ml-1 max-w-56 truncate font-semibold text-neutral-800">{current}</span>
      <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-neutral-400" />
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value as T)} className="absolute inset-0 cursor-pointer opacity-0">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

const Chip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex h-7 items-center rounded-md bg-neutral-100 px-2.5 text-xs text-neutral-700">{children}</span>
);

function EditorHeader({ title, onTitle, updatedAt, menu }: { title: string; onTitle?: (v: string) => void; updatedAt: string; menu?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      {onTitle ? (
        <input
          value={title}
          onChange={(e) => onTitle(e.target.value.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, ""))}
          aria-label="Tool name"
          className="-mx-1.5 min-w-0 flex-1 rounded-md bg-transparent px-1.5 py-0.5 text-lg font-semibold text-neutral-900 hover:bg-neutral-100 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
        />
      ) : (
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
      )}
      <div className="flex shrink-0 items-center gap-2 pt-1">
        <span className="text-xs text-neutral-500">Updated {relativeTime(updatedAt)}</span>
        {menu}
      </div>
    </div>
  );
}

function QuestionRow({ index, text, onSave, onDelete, onSimulate }: { index: number; text: string; onSave: (t: string) => void; onDelete: () => void; onSimulate: () => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(text);
  const commit = () => {
    setEditing(false);
    if (value.trim()) onSave(value.trim());
    else setValue(text);
  };
  return (
    <div className="flex items-center gap-2 rounded-md border border-neutral-200 bg-white px-3 py-2 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
      {editing ? (
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") {
              setValue(text);
              setEditing(false);
            }
          }}
          aria-label={`Question ${index + 1}`}
          className="min-w-0 flex-1 bg-transparent text-[13px] text-neutral-800 focus:outline-none"
        />
      ) : (
        <button type="button" onClick={onSimulate} title="Simulate this question" className="min-w-0 flex-1 truncate py-0.5 text-left text-[13px] text-neutral-800 hover:text-brand-700">
          {index + 1}. {text}
        </button>
      )}
      <KebabMenu
        label={`Question ${index + 1} actions`}
        items={[
          { label: "Simulate", icon: Play, onSelect: onSimulate },
          { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
          { label: "Delete", icon: Trash2, onSelect: onDelete, danger: true },
        ]}
      />
    </div>
  );
}

function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (v: string) => void }) {
  const [value, setValue] = useState("");
  const add = () => {
    if (!value.trim()) return;
    onAdd(value.trim());
    setValue("");
  };
  return (
    <div className="flex items-center gap-2 rounded-md border border-dashed border-neutral-300 bg-white/60 px-3 py-1.5">
      <Plus className="h-3.5 w-3.5 text-neutral-400" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-w-0 flex-1 bg-transparent py-1 text-[13px] placeholder:text-neutral-400 focus:outline-none"
      />
      {value.trim() && (
        <button type="button" onClick={add} className="text-xs font-semibold text-brand-600 hover:underline">
          Add
        </button>
      )}
    </div>
  );
}

export function ToolEditor({
  tool,
  baseTool,
  config,
  onChange,
  onDelete,
  onReset,
  onSimulate,
}: {
  tool: AgentTool;
  baseTool?: AgentTool;
  config: AgentConfiguration;
  onChange: (mutator: (t: AgentTool) => AgentTool) => void;
  onDelete: () => void;
  onReset: () => void;
  onSimulate: (text: string) => void;
}) {
  const set = <K extends keyof AgentTool>(key: K, value: AgentTool[K]) => onChange((t) => ({ ...t, [key]: value }));
  const candidates = ACTION_LINKS.filter((l) => l.azureService === tool.azureService && (l.destinationType === "portal" || l.destinationType === "guided"));
  const behaviours = resolveCapabilities(config, tool);
  const edited = baseTool && JSON.stringify({ ...baseTool, updatedAt: "" }) !== JSON.stringify({ ...tool, updatedAt: "" });

  return (
    <div className="space-y-4 p-5">
      <div>
        <EditorHeader
          title={tool.name}
          onTitle={(v) => set("name", v)}
          updatedAt={tool.updatedAt}
          menu={
            <KebabMenu
              label="Tool actions"
              items={[
                { label: "Reset changes", icon: RotateCcw, onSelect: onReset, disabled: !edited },
                { label: "Delete tool", icon: Trash2, onSelect: onDelete, danger: true },
              ]}
            />
          }
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PillSelect<ToolStatus>
            label="Status"
            value={tool.status}
            onChange={(v) => set("status", v)}
            options={[
              { value: "active", label: "Active" },
              { value: "draft", label: "Draft" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
          <span className="h-4 w-px bg-neutral-300" />
          <PillSelect
            label="Knowledge"
            value={tool.scenarioId}
            onChange={(v) => onChange((t) => ({ ...t, scenarioId: v, azureService: SCENARIOS_BY_ID[v].azureService }))}
            options={SCENARIOS.map((s) => ({ value: s.scenarioId, label: s.label }))}
          />
          <PillSelect<Intent> label="Intent" value={tool.intent} onChange={(v) => set("intent", v)} options={INTENTS.map((i) => ({ value: i, label: i }))} />
        </div>
      </div>

      <SectionCard title="Description">
        <textarea rows={2} value={tool.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe when the agent should use this tool." aria-label="Description" className={fieldClass} />
      </SectionCard>

      <SectionCard
        title="Questions"
        count={tool.questions.length}
        footer={
          <label className="block pt-1">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Trigger keywords</span>
            <input
              value={tool.keywords.join(", ")}
              onChange={(e) => set("keywords", e.target.value.split(",").map((k) => k.trimStart()))}
              aria-label="Trigger keywords"
              className={cn(fieldClass, "py-1.5 font-mono text-xs")}
            />
          </label>
        }
      >
        {tool.questions.map((q, i) => (
          <QuestionRow
            key={`${tool.toolId}-${i}-${q}`}
            index={i}
            text={q}
            onSimulate={() => onSimulate(q)}
            onSave={(v) => set("questions", tool.questions.map((x, j) => (j === i ? v : x)))}
            onDelete={() => set("questions", tool.questions.filter((_, j) => j !== i))}
          />
        ))}
        <AddRow placeholder="Add a question" onAdd={(v) => set("questions", [...tool.questions, v])} />
      </SectionCard>

      <SectionCard
        title="Instructions"
        count={tool.instructions.length}
        footer={
          behaviours.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <span className="text-[11px] text-neutral-500">Response behaviours:</span>
              {behaviours.map((c) => <Badge key={c} tone="brand">{CAPABILITY_LABELS[c]}</Badge>)}
            </div>
          )
        }
      >
        {tool.instructions.map((ins, i) => (
          <div key={ins.instructionId} className={cn("rounded-md border bg-white p-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]", ins.origin ? "border-brand-300" : "border-neutral-200")}>
            <div className="flex items-start gap-2">
              <span className="pt-2 text-[13px] text-neutral-500">{i + 1}.</span>
              <textarea
                rows={2}
                value={ins.text}
                onChange={(e) => set("instructions", tool.instructions.map((x) => (x.instructionId === ins.instructionId ? { ...x, text: e.target.value } : x)))}
                aria-label={`Instruction ${i + 1}`}
                placeholder="Describe the behaviour, e.g. provide the Azure Portal destination and what to inspect."
                className="min-w-0 flex-1 resize-y rounded bg-transparent px-1 py-1.5 text-[13px] leading-relaxed text-neutral-800 focus:bg-neutral-50 focus:outline-none"
              />
              <KebabMenu
                label={`Instruction ${i + 1} actions`}
                items={[{ label: "Delete", icon: Trash2, danger: true, onSelect: () => set("instructions", tool.instructions.filter((x) => x.instructionId !== ins.instructionId)) }]}
              />
            </div>
            {ins.origin && <p className="mt-1 pl-5 text-[11px] font-medium text-brand-700">From {ins.origin.ticketId} supervisor feedback</p>}
          </div>
        ))}
        <button
          type="button"
          onClick={() => set("instructions", [...tool.instructions, { instructionId: createId("ins"), text: "" }])}
          className="flex w-full items-center gap-2 rounded-md border border-dashed border-neutral-300 bg-white/60 px-3 py-2.5 text-[13px] text-neutral-500 hover:text-neutral-800"
        >
          <Plus className="h-3.5 w-3.5" /> Add instruction
        </button>
      </SectionCard>

      <SectionCard title="Self-service actions" count={tool.actionLinkIds.length}>
        {candidates.length ? (
          candidates.map((l) => (
            <label key={l.linkId} className="flex cursor-pointer items-start gap-3 rounded-md border border-neutral-200 bg-white px-3 py-2.5 shadow-[0_1px_2px_rgb(0_0_0/0.03)]">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-brand-500"
                checked={tool.actionLinkIds.includes(l.linkId)}
                onChange={(e) => set("actionLinkIds", e.target.checked ? [...tool.actionLinkIds, l.linkId] : tool.actionLinkIds.filter((id) => id !== l.linkId))}
              />
              <span className="min-w-0">
                <span className="block text-[13px] font-medium text-neutral-800">{l.title}</span>
                {l.portalPath && <span className="block truncate text-xs text-neutral-500">{l.portalPath.join("  ›  ")}</span>}
              </span>
            </label>
          ))
        ) : (
          <p className="px-1 text-xs text-neutral-500">No registered self-service actions for {tool.azureService}.</p>
        )}
      </SectionCard>
    </div>
  );
}

export function GeneralEditor({ config, onChange }: { config: AgentConfiguration; onChange: (mutator: (c: AgentConfiguration) => AgentConfiguration) => void }) {
  return (
    <div className="space-y-4 p-5">
      <div>
        <EditorHeader title="agent_instructions" updatedAt={config.updatedAt} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip>Applies to all tools</Chip>
          <Chip>{config.tools.length} tools</Chip>
        </div>
      </div>
      <SectionCard title="Instructions">
        <textarea rows={7} value={config.instructions} onChange={(e) => onChange((c) => ({ ...c, instructions: e.target.value }))} aria-label="Agent instructions" className={fieldClass} />
      </SectionCard>
      <SectionCard title="Response template">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-neutral-600">Opening</span>
          <textarea rows={2} value={config.responseTemplate.opening} onChange={(e) => onChange((c) => ({ ...c, responseTemplate: { ...c.responseTemplate, opening: e.target.value } }))} className={fieldClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-neutral-600">Closing</span>
          <textarea rows={2} value={config.responseTemplate.closing} onChange={(e) => onChange((c) => ({ ...c, responseTemplate: { ...c.responseTemplate, closing: e.target.value } }))} className={fieldClass} />
        </label>
        <p className="px-1 text-[11px] text-neutral-500">Use {"{service}"} for the Azure service of the matched tool.</p>
      </SectionCard>
    </div>
  );
}
