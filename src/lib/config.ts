// Runtime configuration. All values are optional and come from environment
// variables so the app can be deployed to Azure App Service without code changes.
export const appConfig = {
  environmentName: process.env.NEXT_PUBLIC_APP_ENVIRONMENT ?? "Local prototype",
  // Future agent integration endpoint. When unset the deterministic mock simulator is used.
  agentApiBaseUrl: process.env.NEXT_PUBLIC_AGENT_API_BASE_URL ?? "",
  reviewerName: process.env.NEXT_PUBLIC_DEMO_REVIEWER_NAME ?? "Alex Morgan",
  storageKey: "azure-support-intelligence:state:v1",
};
