import type { AzureService, ResponseBlock } from "@/types";

// Knowledge used by the deterministic simulator to compose responses.
// Each scenario represents a resolution pattern for a family of Azure questions.
export interface ScenarioKnowledge {
  scenarioId: string;
  label: string;
  azureService: AzureService;
  summary: string;
  steps: string[];
  inspect: string[];
  extra?: ResponseBlock[];
  impact: string;
  permissions: string;
  security: string;
  verification: string;
  escalation: string;
  portalLinkIds: string[];
  docLinkIds: string[];
}

export const SCENARIOS: ScenarioKnowledge[] = [
  {
    scenarioId: "appservice-http500",
    label: "App Service – HTTP 500 after deployment",
    azureService: "Azure App Service",
    summary:
      "An HTTP 500 immediately after a deployment usually means the application fails at startup or on its first request – for example a missing app setting or connection string, a runtime version mismatch, or a dependency that was not included in the deployment package.",
    steps: [
      "Confirm the deployment completed successfully in Deployment Center and note the time it finished.",
      "Compare app settings and connection strings with the last working configuration. Settings marked as deployment slot settings do not move during a swap.",
      "Check that the runtime stack and version under Configuration → General settings match what the app was built for.",
      "Enable application logging, reproduce the request and read the exception in Log stream.",
      "If the failure started with this deployment, redeploy the previous build or swap the slot back to restore service while you fix the root cause.",
    ],
    inspect: [
      "Diagnose and solve problems → Availability and Performance → the 'HTTP Server Errors' and 'Web App Down' detectors.",
      "When the first HTTP 500 appeared compared with the deployment timestamp.",
      "Process exits reported by the 'Application Crashes' detector.",
      "The failing URL and exception type shown in Log stream while you reproduce the error.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Enable application logging and stream logs with Azure CLI",
        code: "az webapp log config --name <app-name> --resource-group <resource-group> \\\n  --application-logging filesystem --level information\naz webapp log tail --name <app-name> --resource-group <resource-group>",
      },
    ],
    impact:
      "Filesystem application logging on Windows apps switches itself off after 12 hours and has minimal performance impact. Redeploying or swapping slots restarts the app and briefly interrupts in-flight requests.",
    permissions:
      "Viewing diagnostics requires Reader. Enabling logging, changing settings or swapping slots requires Website Contributor or Contributor on the app.",
    security:
      "Do not paste connection strings or stack traces that contain secrets into public forums. Store secrets in Azure Key Vault and reference them from app settings.",
    verification:
      "I can't see your app, so I can't confirm any setting has changed or that the error is resolved. Re-run the failing request and check the HTTP Server Errors detector to verify.",
    escalation:
      "If the detectors report a platform event, or the app fails without any application-level exception, open a support request so an engineer can review platform telemetry.",
    portalLinkIds: ["lnk-appsvc-diagnose", "lnk-appsvc-logstream"],
    docLinkIds: ["lnk-learn-appsvc-diagnostics", "lnk-learn-appsvc-logs", "lnk-learn-appsvc-slots"],
  },
  {
    scenarioId: "appservice-503-startup",
    label: "App Service – 503 after scale-out (Linux container)",
    azureService: "Azure App Service",
    summary:
      "A 503 shortly after scale-out on a Linux container app usually means new instances are still pulling the image, or the container does not respond on the expected port before the startup time limit expires.",
    steps: [
      "Check the container log for the new instance to see whether the image pull or application start is still in progress.",
      "Confirm the app listens on the port configured in WEBSITES_PORT (or the default port expected by App Service).",
      "If startup legitimately takes longer, raise WEBSITES_CONTAINER_START_TIME_LIMIT (in seconds).",
      "Enable Health check so new instances receive traffic only after they report healthy.",
      "Keep a minimum instance count or use a staging slot with swap warm-up to avoid cold instances during peaks.",
    ],
    inspect: [
      "Availability and Performance detectors for the time window of the scale-out event.",
      "Messages such as \"Container didn't respond to HTTP pings on port\" in the container log.",
      "Instance count changes in the scale-out history.",
    ],
    extra: [
      {
        type: "config",
        title: "Example app settings (adjust to your container)",
        items: [
          { label: "WEBSITES_PORT", value: "8080" },
          { label: "WEBSITES_CONTAINER_START_TIME_LIMIT", value: "600" },
        ],
      },
    ],
    impact:
      "Changing app settings restarts the app. Health check removes unhealthy instances from load balancing, so the health path must only return 200 when the app is ready.",
    permissions: "Changing app settings, scale rules or Health check requires Website Contributor or Contributor.",
    security: "Pull images from a private registry using a managed identity rather than storing registry passwords in app settings.",
    verification:
      "I can't confirm the new settings are active on your app. After the restart, scale out again and watch the container log to verify instances start within the limit.",
    escalation:
      "If instances fail to start even with a generous time limit and no application errors are logged, open a support request for a platform investigation.",
    portalLinkIds: ["lnk-appsvc-diagnose", "lnk-appsvc-logstream"],
    docLinkIds: ["lnk-learn-appsvc-diagnostics", "lnk-learn-appsvc-slots"],
  },
  {
    scenarioId: "functions-timeout",
    label: "Functions – execution timeout",
    azureService: "Azure Functions",
    summary:
      "On the Consumption plan a function times out after 5 minutes by default, and the maximum you can configure is 10 minutes. Work that runs longer needs a different hosting plan or an orchestration pattern.",
    steps: [
      "Confirm the hosting plan of the Function App on its Overview page.",
      "Set functionTimeout in host.json – up to 00:10:00 on the Consumption plan.",
      "For longer work, move to the Flex Consumption or Premium plan, or split the work with Durable Functions.",
      "For HTTP-triggered functions, note that requests are limited to 230 seconds by the load balancer regardless of functionTimeout – use the async HTTP (polling) pattern.",
    ],
    inspect: [
      "Invocation durations for the failing function in the Monitor tab.",
      "Traces such as \"Timeout value of 00:05:00 exceeded by function\" in Application Insights.",
      "Whether timeouts correlate with specific inputs or downstream calls.",
    ],
    extra: [
      {
        type: "code",
        language: "json",
        caption: "host.json",
        code: '{\n  "version": "2.0",\n  "functionTimeout": "00:10:00"\n}',
      },
    ],
    impact:
      "Changing host.json requires a redeploy and restarts the host. Changing hosting plan changes the pricing model and may require recreating the app.",
    permissions: "Deploying configuration requires Website Contributor or Contributor on the Function App.",
    security: "Keep connection strings for downstream services in Key Vault references or use managed identities.",
    verification:
      "I can't confirm the new timeout is in effect. After redeploying, check the Monitor tab to verify long invocations complete.",
    escalation:
      "If executions stop well before the configured timeout without errors, open a support request so an engineer can review host telemetry.",
    portalLinkIds: ["lnk-func-monitor"],
    docLinkIds: ["lnk-learn-func-scale", "lnk-learn-func-hostjson", "lnk-learn-durable"],
  },
  {
    scenarioId: "functions-blobtrigger",
    label: "Functions – blob trigger not firing",
    azureService: "Azure Functions",
    summary:
      "A blob trigger that stops firing is most often caused by a connection setting that points to the wrong account, a container path mismatch, or the polling delay of the classic blob trigger on the Consumption plan.",
    steps: [
      "Verify the trigger's Connection property names an app setting that exists and points to the storage account you upload to.",
      "Check the path (container/{name}) – container names are case-sensitive and must match exactly.",
      "Make sure the function is not disabled and the host is running.",
      "On the Consumption plan the classic polling trigger can be delayed; for low latency use the Event Grid-based blob trigger.",
      "Check the azure-webjobs-hosts container for blob receipts – a blob is not processed twice once a receipt exists.",
    ],
    inspect: [
      "Recent invocations and host errors for the function in the Monitor tab.",
      "Startup errors mentioning the storage connection in Application Insights traces.",
    ],
    extra: [
      {
        type: "config",
        title: "Connection settings",
        items: [
          { label: "Trigger Connection property", value: "MyStorage" },
          { label: "Identity-based app setting", value: "MyStorage__blobServiceUri" },
          { label: "Connection-string app setting", value: "MyStorage" },
        ],
      },
    ],
    impact: "Changing the connection app setting restarts the Function App.",
    permissions:
      "Identity-based connections need Storage Blob Data Owner (or the documented roles) for the Function App identity on the account.",
    security: "Prefer identity-based connections over storage account keys in app settings.",
    verification:
      "I can't confirm the trigger fires after your change. Upload a test blob and check the Monitor tab to verify an invocation appears.",
    escalation: "If the configuration is correct and no invocation appears after an hour, open a support request.",
    portalLinkIds: ["lnk-func-monitor"],
    docLinkIds: ["lnk-learn-func-blobtrigger", "lnk-learn-func-monitoring"],
  },
  {
    scenarioId: "storage-403",
    label: "Storage – 403 authorization error",
    azureService: "Azure Storage",
    summary:
      "AuthorizationPermissionMismatch means the request reached the account but the identity lacks a data-plane role. Owner and Contributor are management-plane roles and do not grant access to blob data.",
    steps: [
      "Assign Storage Blob Data Reader (read) or Storage Blob Data Contributor (read/write) to the identity at the account or container scope.",
      "Wait a few minutes for the role assignment to propagate, then sign in again to refresh the token.",
      "If the error is AuthorizationFailure instead, check the storage account firewall and private endpoint configuration.",
      "When using Azure CLI, pass --auth-mode login so the request uses Entra ID rather than account keys.",
    ],
    inspect: [
      "Access control (IAM) → Role assignments for the calling identity at account and container scope.",
      "Networking → whether public network access is enabled and the client's IP or VNet is allowed.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Assign a data-plane role and test with Entra ID authentication",
        code: 'az role assignment create --assignee <object-id> \\\n  --role "Storage Blob Data Reader" \\\n  --scope /subscriptions/<sub-id>/resourceGroups/<rg>/providers/Microsoft.Storage/storageAccounts/<account>\naz storage blob list --account-name <account> --container-name <container> --auth-mode login',
      },
    ],
    impact: "Granting a data role at account scope allows access to every container – scope to a container where possible.",
    permissions: "Assigning roles requires Owner, User Access Administrator or Role Based Access Control Administrator.",
    security: "Grant least privilege, avoid sharing account keys, and prefer managed identities for applications.",
    verification:
      "I can't verify the role assignment on your account. Re-run the request after propagation to confirm the 403 is gone.",
    escalation: "If the correct data role is assigned and requests still fail after an hour, open a support request.",
    portalLinkIds: ["lnk-storage-iam", "lnk-storage-networking"],
    docLinkIds: ["lnk-learn-storage-authorize", "lnk-learn-storage-assign-role", "lnk-learn-storage-network"],
  },
  {
    scenarioId: "vm-remote-access",
    label: "Virtual Machines – RDP/SSH connectivity",
    azureService: "Azure Virtual Machines",
    summary:
      "Losing RDP or SSH right after a network change usually points to a network security group rule. NSGs can apply at both the subnet and the network interface, and traffic must be allowed by both.",
    steps: [
      "Run Connection troubleshoot or IP flow verify for the VM's port (3389 or 22) from your client IP.",
      "Review the effective security rules on the network interface – check both subnet and NIC NSGs for a higher-priority deny.",
      "Confirm the VM is running and the guest OS has booted using Boot diagnostics.",
      "If the network path is open, use Run command or Reset password → Reset configuration only to repair the remote access configuration.",
    ],
    inspect: [
      "Help → Connection troubleshoot result and the rule it reports.",
      "Networking → Effective security rules for the VM's network interface.",
      "Boot diagnostics screenshot to confirm the OS is at the login screen.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Check whether inbound RDP is allowed with Network Watcher",
        code: "az network watcher test-ip-flow --vm <vm-name> --resource-group <rg> \\\n  --direction Inbound --protocol TCP \\\n  --local <vm-private-ip>:3389 --remote <client-public-ip>:60000",
      },
    ],
    impact: "Editing NSG rules takes effect within seconds and can affect every resource in the subnet.",
    permissions: "Changing NSG rules requires Network Contributor on the NSG.",
    security:
      "Avoid allowing 3389/22 from Any or Internet. Use Azure Bastion or just-in-time VM access to limit exposure.",
    verification:
      "I can't confirm the NSG change on your subscription. Re-run IP flow verify to confirm the traffic is now allowed.",
    escalation:
      "If IP flow verify shows the traffic as allowed and boot diagnostics look healthy but you still cannot connect, open a support request.",
    portalLinkIds: ["lnk-vm-connect-troubleshoot", "lnk-vm-bootdiag"],
    docLinkIds: ["lnk-learn-vm-rdp", "lnk-learn-ipflow", "lnk-learn-vm-bootdiag"],
  },
  {
    scenarioId: "sql-firewall",
    label: "SQL Database – client IP not allowed",
    azureService: "Azure SQL Database",
    summary:
      "Error 40615 (\"Client with IP address … is not allowed to access the server\") means the server-level firewall rejected the client's public IP before authentication.",
    steps: [
      "Add a server-level firewall rule for the client's public IP address shown in the error message.",
      "If the client is an Azure service such as App Service, use its outbound IP addresses, a VNet rule or a private endpoint.",
      "Allow up to five minutes for new firewall rules to take effect.",
      "Confirm the connection string targets the right server name (<server>.database.windows.net) and port 1433.",
    ],
    inspect: [
      "Security → Networking → the current firewall rules and public network access setting.",
      "The client IP reported in the error compared with existing rules.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Add a firewall rule with Azure CLI",
        code: "az sql server firewall-rule create --resource-group <rg> --server <server> \\\n  --name AllowClient --start-ip-address <client-ip> --end-ip-address <client-ip>",
      },
    ],
    impact: "Firewall rules apply to every database on the logical server.",
    permissions: "Managing firewall rules requires SQL Server Contributor or SQL Security Manager.",
    security:
      "\"Allow Azure services and resources to access this server\" permits traffic from any Azure customer – prefer private endpoints or specific IP ranges.",
    verification: "I can't confirm the rule exists on your server. Retry the connection after a few minutes to verify.",
    escalation: "If the rule is present and the error persists beyond 15 minutes, open a support request.",
    portalLinkIds: ["lnk-sql-firewall"],
    docLinkIds: ["lnk-learn-sql-errors", "lnk-learn-sql-firewall"],
  },
  {
    scenarioId: "aks-crashloop",
    label: "AKS – CrashLoopBackOff after upgrade",
    azureService: "Azure Kubernetes Service",
    summary:
      "CrashLoopBackOff after a cluster upgrade is normally an application or configuration issue surfaced by the upgrade – for example removed Kubernetes APIs, changed node images, or memory limits that are now enforced differently.",
    steps: [
      "Describe the failing pod and read the last state and exit code (for example OOMKilled or exit code 1).",
      "Read the previous container logs to see why the process exited.",
      "Check whether manifests or Helm charts use Kubernetes APIs removed in the new version.",
      "Run AKS Diagnose and solve problems to rule out node or networking issues introduced by the upgrade.",
    ],
    inspect: [
      "Diagnose and solve problems → Cluster and Control Plane Availability and Node Health detectors.",
      "Container insights → restart counts and OOMKilled events per workload.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Inspect the failing pod",
        code: "kubectl get pods -n <namespace>\nkubectl describe pod <pod-name> -n <namespace>\nkubectl logs <pod-name> -n <namespace> --previous",
      },
    ],
    impact: "Rolling back application manifests restarts pods; AKS control plane versions cannot be downgraded.",
    permissions: "Running diagnostics requires Reader; kubectl access requires a cluster role with read access to pods and logs.",
    security: "Avoid granting cluster-admin for troubleshooting – use a namespaced read-only role.",
    verification:
      "I can't see your cluster, so I can't confirm the pods are healthy. Run kubectl get pods to verify they stay Running.",
    escalation:
      "If system pods in kube-system are also crash-looping after the upgrade, open a support request – this may be a platform issue.",
    portalLinkIds: ["lnk-aks-diagnose"],
    docLinkIds: ["lnk-learn-aks-diagnostics", "lnk-learn-aks-monitor"],
  },
  {
    scenarioId: "entra-ca",
    label: "Entra ID – blocked by Conditional Access",
    azureService: "Microsoft Entra ID",
    summary:
      "AADSTS53003 means a Conditional Access policy evaluated the sign-in and blocked it, or required a control (such as a compliant device) that wasn't satisfied.",
    steps: [
      "Locate the failed sign-in in the sign-in logs using the time, user and correlation ID from the error page.",
      "Open the Conditional Access tab of the event to see which policy applied and which grant control failed.",
      "Use the What If tool to test the same user, app and conditions against your policies.",
      "Satisfy the required control (for example register or make the device compliant) instead of excluding the user.",
    ],
    inspect: [
      "Sign-in logs → the failed event → Conditional Access tab → policy result 'Failure'.",
      "Device info and location details recorded for the sign-in.",
    ],
    impact: "Changing or excluding users from Conditional Access policies affects your organisation's security posture.",
    permissions: "Reading sign-in logs requires Reports Reader or Security Reader; changing policies requires Conditional Access Administrator.",
    security: "Never disable a Conditional Access policy to unblock one user – involve your identity administrator.",
    verification: "I can't confirm the policy outcome in your tenant. Sign in again and check the new sign-in event to verify.",
    escalation:
      "Policy changes must be approved by your tenant's identity administrator. If the policy result looks incorrect, open a support request with the correlation ID.",
    portalLinkIds: ["lnk-entra-signins"],
    docLinkIds: ["lnk-learn-entra-ca", "lnk-learn-entra-signins"],
  },
  {
    scenarioId: "network-pe-dns",
    label: "Networking – private endpoint resolves to public IP",
    azureService: "Azure Networking",
    summary:
      "If a private endpoint's name resolves to a public IP, the client is not using a DNS server that can see the privatelink zone – typically the zone isn't linked to the VNet, or on-premises DNS doesn't forward to Azure.",
    steps: [
      "Run nslookup for the service's public FQDN (not the privatelink name) from the affected client.",
      "Confirm a private DNS zone with the correct privatelink name exists and contains an A record for the endpoint.",
      "Link the private DNS zone to the VNet used for name resolution.",
      "From on-premises, add a conditional forwarder to an Azure DNS Private Resolver inbound endpoint (or DNS forwarder in Azure).",
    ],
    inspect: [
      "Private DNS zone → Recordsets: the A record and IP for your endpoint.",
      "Private DNS zone → Virtual network links: the client VNet is linked.",
    ],
    extra: [
      {
        type: "code",
        language: "bash",
        caption: "Check name resolution from the client",
        code: "nslookup <account>.blob.core.windows.net",
      },
    ],
    impact: "Linking a zone to a VNet changes resolution for every resource in that VNet.",
    permissions: "Linking zones requires Private DNS Zone Contributor and Network Contributor on the VNet.",
    security: "Once private resolution works, consider disabling public network access on the target resource.",
    verification:
      "I can't verify DNS from your network. Re-run nslookup after the change and confirm it returns the private IP.",
    escalation: "If resolution is correct but connections still fail, open a support request with the nslookup output.",
    portalLinkIds: ["lnk-net-private-dns"],
    docLinkIds: ["lnk-learn-pe-dns", "lnk-learn-dns-resolver"],
  },
];

export const SCENARIOS_BY_ID: Record<string, ScenarioKnowledge> = Object.fromEntries(
  SCENARIOS.map((s) => [s.scenarioId, s]),
);
