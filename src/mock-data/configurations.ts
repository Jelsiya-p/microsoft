import type { AgentConfiguration, AgentTool, AzureService, FailureReason, Intent, ToolInstruction } from "@/types";

export const AGENT_ID = "asi-support-agent";

export const AZURE_SERVICES: AzureService[] = [
  "Azure App Service",
  "Azure Functions",
  "Azure Virtual Machines",
  "Azure Storage",
  "Azure Networking",
  "Azure Kubernetes Service",
  "Azure SQL Database",
  "Microsoft Entra ID",
];

export const INTENTS: Intent[] = ["Troubleshooting", "Configuration", "Access & Identity", "Connectivity", "Performance"];

const BASELINE_DATE = "2026-11-02T09:00:00.000Z";

const STEPS = "Present troubleshooting as numbered steps, ordered from least to most disruptive.";
const DOCS = "Include links to official Microsoft Learn documentation for every recommended fix.";
const PORTAL = "Where a self-service action is configured for this tool, add it as an Azure Portal action card so the customer can act directly.";
const SECRETS = "Never ask customers to paste keys or connection strings. Recommend managed identities and Key Vault for secrets.";
const ESCALATE = "Escalate to a human support engineer when the issue persists after self-service steps or a platform incident is suspected.";

let seq = 0;
const ins = (...texts: string[]): ToolInstruction[] => texts.map((text) => ({ instructionId: `ins-base-${++seq}`, text }));

const tool = (t: Omit<AgentTool, "status" | "updatedAt"> & Partial<Pick<AgentTool, "status" | "updatedAt">>): AgentTool => ({
  status: "active",
  updatedAt: BASELINE_DATE,
  ...t,
});

const BASELINE_TOOLS: AgentTool[] = [
  tool({
    toolId: "tool-appsvc-http500",
    name: "app_service_http_500",
    azureService: "Azure App Service",
    intent: "Troubleshooting",
    scenarioId: "appservice-http500",
    description: "Use this tool to help customers diagnose HTTP 500 errors on Azure App Service, especially right after a deployment.",
    questions: [
      "My App Service returns HTTP 500 after deployment.",
      "My web app shows Internal Server Error after a new release.",
      "How do I find out why my App Service is failing with 500.31?",
      "The site worked before the deployment, now every request fails.",
      "Where can I see the exception behind an HTTP 500 on App Service?",
    ],
    keywords: ["app service", "web app", "http 500", "500", "internal server error", "deployment"],
    instructions: ins(STEPS, DOCS),
    actionLinkIds: ["lnk-appsvc-diagnose", "lnk-appsvc-logstream"],
  }),
  tool({
    toolId: "tool-appsvc-startup",
    name: "app_service_container_startup",
    azureService: "Azure App Service",
    intent: "Performance",
    scenarioId: "appservice-503-startup",
    description: "Use this tool when a Linux container app returns 503 while new instances start after scale-out.",
    questions: [
      "My container app returns 503 for a few minutes after scale-out.",
      "Container didn't respond to HTTP pings on port.",
      "How do I stop 503 errors when autoscale adds an instance?",
    ],
    keywords: ["503", "scale out", "scale-out", "container", "startup", "http pings"],
    instructions: ins(STEPS, DOCS, PORTAL),
    actionLinkIds: ["lnk-appsvc-diagnose", "lnk-appsvc-logstream"],
  }),
  tool({
    toolId: "tool-func-timeout",
    name: "functions_timeout",
    azureService: "Azure Functions",
    intent: "Performance",
    scenarioId: "functions-timeout",
    description: "Use this tool to explain function timeouts per hosting plan and how to handle long-running work.",
    questions: [
      "My Azure Function times out after 5 minutes on the Consumption plan.",
      "How do I increase functionTimeout?",
      "What is the maximum timeout for Azure Functions?",
      "My HTTP-triggered function stops after 230 seconds.",
    ],
    keywords: ["function", "timeout", "timed out", "5 minutes", "functiontimeout", "consumption"],
    instructions: ins(STEPS, DOCS, PORTAL),
    actionLinkIds: ["lnk-func-monitor"],
  }),
  tool({
    toolId: "tool-func-blob",
    name: "functions_blob_trigger",
    azureService: "Azure Functions",
    intent: "Configuration",
    scenarioId: "functions-blobtrigger",
    description: "Use this tool when a blob-triggered function stops firing, usually after a storage or connection change.",
    questions: [
      "My blob trigger is not firing anymore.",
      "Blob-triggered function not triggering after moving storage account.",
      "Why is my function not picking up new blobs?",
    ],
    keywords: ["blob trigger", "blobtrigger", "not firing", "not triggering", "trigger"],
    instructions: ins(STEPS, DOCS, PORTAL),
    actionLinkIds: ["lnk-func-monitor"],
  }),
  tool({
    toolId: "tool-storage-403",
    name: "storage_authorization_403",
    azureService: "Azure Storage",
    intent: "Access & Identity",
    scenarioId: "storage-403",
    description: "Use this tool to resolve 403 authorization errors when accessing blob data with Entra ID.",
    questions: [
      "Listing blobs fails with 403 AuthorizationPermissionMismatch.",
      "I am Owner but cannot read blobs.",
      "My managed identity gets 403 reading from a storage account.",
      "This request is not authorized to perform this operation using this permission.",
    ],
    keywords: ["storage", "403", "authorization", "authorizationpermissionmismatch", "blob", "authentication"],
    instructions: ins(STEPS, DOCS, PORTAL, SECRETS),
    actionLinkIds: ["lnk-storage-iam", "lnk-storage-networking"],
  }),
  tool({
    toolId: "tool-vm-remote",
    name: "vm_remote_access",
    azureService: "Azure Virtual Machines",
    intent: "Connectivity",
    scenarioId: "vm-remote-access",
    description: "Use this tool when customers cannot RDP or SSH to a virtual machine, typically after a network change.",
    questions: [
      "I cannot RDP to my virtual machine after an NSG change.",
      "SSH to my Linux VM times out.",
      "Which NSG rule is blocking port 3389?",
      "My VM is running but the remote connection fails.",
    ],
    keywords: ["vm", "virtual machine", "rdp", "ssh", "3389", "nsg", "connectivity", "connect"],
    instructions: ins(STEPS, DOCS, PORTAL, SECRETS),
    actionLinkIds: ["lnk-vm-connect-troubleshoot", "lnk-vm-bootdiag"],
  }),
  tool({
    toolId: "tool-sql-firewall",
    name: "sql_firewall_40615",
    azureService: "Azure SQL Database",
    intent: "Connectivity",
    scenarioId: "sql-firewall",
    description: "Use this tool for error 40615 when a client IP is not allowed by the Azure SQL server firewall.",
    questions: [
      "Client with IP address is not allowed to access the server.",
      "I get error 40615 connecting to Azure SQL Database.",
      "I can connect from the office but not from home.",
    ],
    keywords: ["sql", "40615", "firewall", "client with ip", "database"],
    instructions: ins(STEPS, DOCS, PORTAL, SECRETS),
    actionLinkIds: ["lnk-sql-firewall"],
  }),
  tool({
    toolId: "tool-aks-crash",
    name: "aks_crashloop_after_upgrade",
    azureService: "Azure Kubernetes Service",
    intent: "Troubleshooting",
    scenarioId: "aks-crashloop",
    description: "Use this tool when pods enter CrashLoopBackOff after an AKS cluster upgrade.",
    questions: [
      "Pods are in CrashLoopBackOff after upgrading AKS.",
      "How do I find why my pods keep restarting after the upgrade?",
      "Deployments fail after Kubernetes version upgrade.",
    ],
    keywords: ["aks", "kubernetes", "crashloopbackoff", "pod", "upgrade", "kubectl"],
    instructions: ins(STEPS, DOCS, PORTAL, ESCALATE),
    actionLinkIds: ["lnk-aks-diagnose"],
  }),
  tool({
    toolId: "tool-entra-ca",
    name: "entra_conditional_access_block",
    azureService: "Microsoft Entra ID",
    intent: "Access & Identity",
    scenarioId: "entra-ca",
    description: "Use this tool to explain AADSTS53003 sign-in blocks caused by Conditional Access policies.",
    questions: [
      "AADSTS53003 access has been blocked by Conditional Access policies.",
      "Which Conditional Access policy is blocking this user?",
      "A user cannot sign in from a new laptop.",
    ],
    keywords: ["entra", "aadsts53003", "conditional access", "sign-in", "sign in", "blocked"],
    instructions: ins(STEPS, DOCS, PORTAL, ESCALATE),
    actionLinkIds: ["lnk-entra-signins"],
  }),
  tool({
    toolId: "tool-net-pe-dns",
    name: "private_endpoint_dns",
    azureService: "Azure Networking",
    intent: "Configuration",
    scenarioId: "network-pe-dns",
    description: "Use this tool when a private endpoint name resolves to a public IP instead of its private address.",
    questions: [
      "My private endpoint resolves to a public IP from on-premises.",
      "nslookup returns the public IP for my storage private endpoint.",
      "How do I configure DNS for a private endpoint?",
    ],
    keywords: ["private endpoint", "privatelink", "dns", "nslookup", "public ip", "resolves"],
    instructions: ins(STEPS, DOCS, PORTAL),
    actionLinkIds: ["lnk-net-private-dns"],
  }),
];

export const BASELINE_CONFIGURATION: AgentConfiguration = {
  configurationId: "cfg-v1.0",
  agentId: AGENT_ID,
  version: "1.0",
  status: "published",
  updatedAt: BASELINE_DATE,
  approvedBy: "AI Operations",
  changeSummary: "Initial configuration for Azure community support pilot.",
  linkedEvaluationIds: [],
  instructions:
    "You are the Azure Support Intelligence assistant for Microsoft Azure community questions.\n" +
    "Identify the Azure service involved, explain the most likely cause in plain language, and give clear troubleshooting steps.\n" +
    "Be courteous and concise. Do not guess resource names, subscription details or customer data.",
  tools: BASELINE_TOOLS,
  responseTemplate: {
    opening: "Thanks for your question about {service}. Here is the most likely cause and how to resolve it.",
    closing: "If these steps don't resolve the issue, reply with what you found and we'll help with the next step.",
  },
};

export const INSTRUCTION_TEMPLATES = {
  portal:
    "When an Azure troubleshooting question can be addressed through a relevant Azure Portal diagnostic experience, provide the direct portal destination and explain what the user should inspect. Include official documentation when additional guidance is needed.",
  impact:
    "When providing a configuration change, explain its potential impact and required permissions. Never claim that the change has been completed unless there is verified evidence.",
  security: "Call out security considerations: recommend least privilege, managed identities and Key Vault, and never ask for secrets.",
  escalation: "Escalate to a human support engineer when self-service steps are exhausted or a platform incident is suspected.",
};

// Instruction suggested to the trainer for a given supervisor failure reason.
export function suggestedInstruction(reason: FailureReason | null, feedback: string): string {
  switch (reason) {
    case "Missing self-service action":
    case "Incorrect or irrelevant link":
    case "Incomplete troubleshooting steps":
    case "Poor explanation":
      return INSTRUCTION_TEMPLATES.portal;
    case "Incorrect technical solution":
    case "Hallucinated information":
      return INSTRUCTION_TEMPLATES.impact;
    case "Missing security considerations":
      return INSTRUCTION_TEMPLATES.security;
    case "Should have escalated to a human":
      return INSTRUCTION_TEMPLATES.escalation;
    default:
      return feedback;
  }
}
