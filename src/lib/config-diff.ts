import type { AgentConfiguration } from "@/types";

export interface ConfigChange {
  area: "Agent instructions" | "Response template" | "Tool";
  kind: "added" | "removed" | "modified";
  label: string;
  toolId?: string;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
// updatedAt alone is not a meaningful change.
const comparable = <T extends { updatedAt: string }>(item: T) => ({ ...item, updatedAt: "" });

export function diffConfigurations(base: AgentConfiguration, next: AgentConfiguration): ConfigChange[] {
  const changes: ConfigChange[] = [];
  if (base.instructions !== next.instructions) changes.push({ area: "Agent instructions", kind: "modified", label: "Agent instructions" });
  if (!same(base.responseTemplate, next.responseTemplate)) changes.push({ area: "Response template", kind: "modified", label: "Response template" });
  const before = new Map(base.tools.map((t) => [t.toolId, t]));
  const after = new Map(next.tools.map((t) => [t.toolId, t]));
  for (const [id, tool] of after) {
    const prev = before.get(id);
    if (!prev) changes.push({ area: "Tool", kind: "added", label: tool.name, toolId: id });
    else if (!same(comparable(prev), comparable(tool))) changes.push({ area: "Tool", kind: "modified", label: tool.name, toolId: id });
  }
  for (const [id, tool] of before) if (!after.has(id)) changes.push({ area: "Tool", kind: "removed", label: tool.name, toolId: id });
  return changes;
}

export function summarizeChanges(changes: ConfigChange[]): string {
  if (!changes.length) return "No changes from the base configuration.";
  return (
    changes
      .map((c) => `${c.kind === "added" ? "Added" : c.kind === "removed" ? "Removed" : "Updated"} ${c.area === "Tool" ? `tool ${c.label}` : c.label.toLowerCase()}`)
      .join("; ") + "."
  );
}
