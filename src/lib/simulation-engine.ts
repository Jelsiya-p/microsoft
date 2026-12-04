import { ACTION_LINKS_BY_ID } from "@/mock-data/action-links";
import { SCENARIOS_BY_ID, type ScenarioKnowledge } from "@/mock-data/scenarios";
import type {
  ActionLink,
  AgentConfiguration,
  AgentTool,
  AIResponse,
  AzureService,
  Capability,
  KnowledgeReference,
  ResponseBlock,
  SimulationTrace,
} from "@/types";

// Deterministic response composition used for the prototype. No language model is
// involved: the question is matched to a tool, behaviours are switched on by keywords
// in the global and tool instructions, and content comes from the scenario library.

const CAPABILITY_PATTERNS: { capability: Capability; pattern: RegExp }[] = [
  { capability: "numbered-steps", pattern: /numbered steps|step-by-step|troubleshooting steps/i },
  { capability: "portal-action", pattern: /azure portal|portal destination|portal action|action card|deep link/i },
  { capability: "inspect-guidance", pattern: /\binspect|what (the user|they|customers?) should (check|look)/i },
  { capability: "documentation", pattern: /documentation|microsoft learn|\bdocs\b/i },
  { capability: "impact-and-permissions", pattern: /\bimpact\b|permissions?\b/i },
  { capability: "no-unverified-claims", pattern: /never claim|verified evidence|do not claim/i },
  { capability: "security", pattern: /security|least privilege|secrets?\b|credentials?\b/i },
  { capability: "escalation", pattern: /escalat/i },
];

export const CAPABILITY_LABELS: Record<Capability, string> = {
  "numbered-steps": "Numbered steps",
  "portal-action": "Portal action cards",
  "inspect-guidance": "What to inspect",
  documentation: "Microsoft Learn links",
  "impact-and-permissions": "Impact & permissions",
  "no-unverified-claims": "No unverified claims",
  security: "Security guidance",
  escalation: "Human escalation",
};

export function detectCapabilities(text: string): Capability[] {
  return CAPABILITY_PATTERNS.filter(({ pattern }) => pattern.test(text)).map(({ capability }) => capability);
}

export function toolForScenario(config: AgentConfiguration, scenarioId: string): AgentTool | null {
  return config.tools.find((t) => t.scenarioId === scenarioId && t.status !== "inactive") ?? config.tools.find((t) => t.scenarioId === scenarioId) ?? null;
}

export function resolveCapabilities(config: AgentConfiguration, tool: AgentTool): Capability[] {
  const found = new Set<Capability>(detectCapabilities(config.instructions));
  for (const i of tool.instructions) detectCapabilities(i.text).forEach((c) => found.add(c));
  return CAPABILITY_PATTERNS.map((p) => p.capability).filter((c) => found.has(c));
}

export interface ClassificationResult {
  tool: AgentTool;
  confidence: number;
  hits: number;
}

const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Keyword hits plus a bonus when the message matches one of the tool's example questions.
export function classifyQuestion(text: string, tools: AgentTool[]): ClassificationResult | null {
  const lower = text.toLowerCase();
  const norm = normalize(text);
  let best: ClassificationResult | null = null;
  for (const tool of tools) {
    let hits = tool.keywords.filter((k) => k.trim() && lower.includes(k.trim().toLowerCase())).length;
    if (tool.questions.some((q) => q.trim() && normalize(q) === norm)) hits += 3;
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { tool, hits, confidence: Math.min(0.97, 0.55 + hits * 0.1) };
    }
  }
  return best;
}

export interface SimulationRequest {
  input: string;
  configuration: AgentConfiguration;
  ticketId?: string | null;
  // When the request comes from a known ticket, its scenario is authoritative.
  scenarioId?: string;
  references?: KnowledgeReference[];
  responseId: string;
  generatedAt: string;
}

const linksFor = (ids: string[]): ActionLink[] =>
  ids.map((id) => ACTION_LINKS_BY_ID[id]).filter((l): l is ActionLink => Boolean(l));

function renderTemplate(template: string, service: AzureService): string {
  return template.replaceAll("{service}", service);
}

function composeBlocks(
  scenario: ScenarioKnowledge,
  capabilities: Capability[],
  config: AgentConfiguration,
): ResponseBlock[] {
  const has = (c: Capability) => capabilities.includes(c);
  const blocks: ResponseBlock[] = [];
  const { opening, closing } = config.responseTemplate;

  if (opening.trim()) blocks.push({ type: "paragraph", text: renderTemplate(opening, scenario.azureService) });
  blocks.push({ type: "paragraph", text: scenario.summary });

  if (has("numbered-steps")) {
    blocks.push({ type: "steps", title: "Troubleshooting steps", items: scenario.steps });
  } else {
    blocks.push({ type: "paragraph", text: scenario.steps.join(" ") });
  }

  if (has("inspect-guidance") && scenario.inspect.length) {
    blocks.push({ type: "checklist", title: "What to inspect", items: scenario.inspect });
  }

  blocks.push(...(scenario.extra ?? []));

  if (has("impact-and-permissions")) {
    blocks.push({ type: "note", title: "Impact", text: scenario.impact });
    blocks.push({ type: "note", title: "Required permissions", text: scenario.permissions });
  }
  if (has("security")) blocks.push({ type: "warning", text: scenario.security });
  if (has("no-unverified-claims")) blocks.push({ type: "note", title: "Verification", text: scenario.verification });
  if (has("escalation")) blocks.push({ type: "escalation", text: scenario.escalation });

  if (closing.trim()) blocks.push({ type: "paragraph", text: renderTemplate(closing, scenario.azureService) });
  return blocks;
}

function selectActionLinks(scenario: ScenarioKnowledge, tool: AgentTool, capabilities: Capability[], notes: string[]): ActionLink[] {
  const links: ActionLink[] = [];
  if (capabilities.includes("portal-action")) {
    if (!tool.actionLinkIds.length) notes.push(`An instruction requests portal actions, but ${tool.name} has no self-service actions selected.`);
    links.push(...linksFor(tool.actionLinkIds));
  }
  if (capabilities.includes("documentation")) links.push(...linksFor(scenario.docLinkIds));
  if (capabilities.includes("escalation")) links.push(...linksFor(["lnk-escalate-support"]));
  return links;
}

export function simulateResponse(req: SimulationRequest): AIResponse {
  const { configuration: config } = req;
  const notes: string[] = [];
  const classification = req.scenarioId ? null : classifyQuestion(req.input, config.tools);
  const tool = req.scenarioId ? toolForScenario(config, req.scenarioId) : (classification?.tool ?? null);
  const scenario = tool ? SCENARIOS_BY_ID[tool.scenarioId] : undefined;

  const base = {
    responseId: req.responseId,
    ticketId: req.ticketId ?? "playground",
    agentId: config.agentId,
    generatedAt: req.generatedAt,
    references: req.references ?? [],
  };
  const trace = (capabilities: Capability[]): SimulationTrace => ({
    mode: "deterministic-simulation",
    configurationId: config.configurationId,
    configurationVersion: config.version,
    tool: tool ? { toolId: tool.toolId, name: tool.name, confidence: Number((classification?.confidence ?? 1).toFixed(2)) } : null,
    capabilities,
    notes,
  });

  if (!tool || !scenario) {
    notes.push("No tool matched this question.");
    return {
      ...base,
      actionLinks: linksFor(["lnk-escalate-support"]),
      content: [
        { type: "paragraph", text: "No tool covers this question yet, so the agent would not attempt an answer." },
        { type: "escalation", text: "Route this question to a human support engineer, or add a tool that covers it." },
      ],
      trace: trace([]),
    };
  }

  if (tool.status === "inactive") {
    notes.push(`${tool.name} is inactive.`);
    return {
      ...base,
      actionLinks: linksFor(["lnk-escalate-support"]),
      content: [{ type: "escalation", text: `Automated answers for this question are turned off. Route it to a human ${scenario.azureService} support engineer.` }],
      trace: trace(["escalation"]),
    };
  }

  const capabilities = resolveCapabilities(config, tool);
  const content = composeBlocks(scenario, capabilities, config);
  const actionLinks = selectActionLinks(scenario, tool, capabilities, notes);
  return { ...base, content, actionLinks, trace: trace(capabilities) };
}
