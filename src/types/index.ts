// Core data contracts. Kept free of UI concerns so that mock services can be
// replaced by API-backed implementations without touching components.

export type AzureService =
  | "Azure App Service"
  | "Azure Functions"
  | "Azure Virtual Machines"
  | "Azure Storage"
  | "Azure Networking"
  | "Azure Kubernetes Service"
  | "Azure SQL Database"
  | "Microsoft Entra ID";

export type Intent =
  | "Troubleshooting"
  | "Configuration"
  | "Access & Identity"
  | "Connectivity"
  | "Performance";

export type TicketSource = "Microsoft Q&A" | "Internal sample";

export type TicketStatus = "pending_review" | "passed" | "failed" | "retrained";

export type Language = "English" | "Spanish" | "German";

export interface CommunityAnswer {
  answerId: string;
  author: string;
  role: "Community member" | "Microsoft employee" | "MVP";
  content: string;
  upvotes: number;
  isAccepted: boolean;
  postedAt: string;
}

export interface KnowledgeReference {
  referenceId: string;
  title: string;
  kind: "microsoft-learn" | "community-thread" | "internal-kb";
  url?: string;
}

export type ResponseBlock =
  | { type: "paragraph"; text: string }
  | { type: "steps"; title?: string; items: string[] }
  | { type: "checklist"; title: string; items: string[] }
  | { type: "code"; language: string; code: string; caption?: string }
  | { type: "config"; title: string; items: { label: string; value: string }[] }
  | { type: "warning"; text: string }
  | { type: "note"; title: string; text: string }
  | { type: "escalation"; text: string };

export type DestinationType = "portal" | "learn" | "guided" | "escalation";

export type ValidationStatus = "verified" | "demo" | "unverified";

export interface ActionLink {
  linkId: string;
  title: string;
  description: string;
  destinationType: DestinationType;
  url: string;
  // Human-readable navigation path once the destination is open, e.g. for portal blades that need a resource.
  portalPath?: string[];
  azureService: AzureService | "All services";
  requiredPermissions: string[];
  expectedOutcome: string;
  validationStatus: ValidationStatus;
  validationNote?: string;
  sourceReference: string;
  lastVerifiedAt?: string;
  relatedLinkId?: string;
}

// Behaviours the deterministic simulator can switch on, inferred from rule text.
export type Capability =
  | "numbered-steps"
  | "portal-action"
  | "inspect-guidance"
  | "documentation"
  | "impact-and-permissions"
  | "no-unverified-claims"
  | "security"
  | "escalation";

export interface SimulationTrace {
  mode: "deterministic-simulation";
  configurationId: string;
  configurationVersion: string;
  tool: { toolId: string; name: string; confidence: number } | null;
  capabilities: Capability[];
  notes: string[];
}

export interface AIResponse {
  responseId: string;
  ticketId: string;
  content: ResponseBlock[];
  actionLinks: ActionLink[];
  references: KnowledgeReference[];
  agentId: string;
  generatedAt: string;
  trace?: SimulationTrace;
}

export interface SupportTicket {
  ticketId: string;
  title: string;
  question: string;
  product: string;
  azureService: AzureService;
  intent: Intent;
  category: string;
  source: TicketSource;
  language: Language;
  region: string;
  status: TicketStatus;
  askedBy: string;
  tags: string[];
  scenarioId: string;
  communityAnswers: CommunityAnswer[];
  acceptedResolution: string | null;
  knowledgeReferences: KnowledgeReference[];
  aiResponse: AIResponse;
  createdAt: string;
  updatedAt: string;
}

export type FailureReason =
  | "Incorrect technical solution"
  | "Incomplete troubleshooting steps"
  | "Wrong Azure service identification"
  | "Incorrect or irrelevant link"
  | "Missing self-service action"
  | "Poor explanation"
  | "Poor tone"
  | "Missing security considerations"
  | "Hallucinated information"
  | "Should have escalated to a human"
  | "Other";

export interface Evaluation {
  evaluationId: string;
  ticketId: string;
  responseId: string;
  status: "passed" | "failed";
  failureReason: FailureReason | null;
  feedback: string;
  badFail: boolean;
  reviewedAt: string;
  reviewer: string;
  configurationVersion: string;
}

export type ToolStatus = "active" | "draft" | "inactive";

export interface ToolInstruction {
  instructionId: string;
  text: string;
  origin?: { ticketId: string; evaluationId: string };
}

// A tool is one resolution capability of the agent, covering a family of Azure questions.
// Its questions and keywords act as the classifier; its instructions act as resolution rules.
export interface AgentTool {
  toolId: string;
  name: string;
  azureService: AzureService;
  intent: Intent;
  scenarioId: string;
  status: ToolStatus;
  description: string;
  questions: string[];
  keywords: string[];
  instructions: ToolInstruction[];
  actionLinkIds: string[];
  updatedAt: string;
}

export interface ResponseTemplate {
  opening: string;
  closing: string;
}

export type ConfigurationStatus = "published" | "approved" | "draft" | "rejected" | "superseded";

export interface AgentConfiguration {
  configurationId: string;
  agentId: string;
  version: string;
  // Global instructions applied to every tool.
  instructions: string;
  tools: AgentTool[];
  responseTemplate: ResponseTemplate;
  status: ConfigurationStatus;
  basedOnVersion?: string;
  changeSummary?: string;
  linkedEvaluationIds: string[];
  approvedBy?: string;
  updatedAt: string;
}

export interface SimulationRun {
  runId: string;
  ticketId: string | null;
  input: string;
  configurationId: string;
  configurationVersion: string;
  response: AIResponse;
  ranAt: string;
}

export interface ValidationCheck {
  checkId: string;
  label: string;
  result: "pass" | "fail" | "manual";
  detail: string;
}

export interface SupervisorFilters {
  azureService: AzureService | "all";
  intent: Intent | "all";
  status: TicketStatus | "all";
  source: TicketSource | "all";
  language: Language | "all";
  region: string;
}

export interface ActivityEntry {
  activityId: string;
  at: string;
  actor: string;
  kind: "evaluation" | "configuration" | "simulation" | "system";
  message: string;
  ticketId?: string;
}
