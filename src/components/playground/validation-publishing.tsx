"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, CircleHelp, ClipboardCheck, GitCompare, Loader2, PlayCircle, Rocket, Save, ShieldCheck, XCircle } from "lucide-react";
import { WorkflowStepper } from "@/components/layout/workflow-stepper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, TextArea } from "@/components/ui/form-controls";
import { EmptyState } from "@/components/ui/page-header";
import { useToast } from "@/components/ui/toast";
import { useRegressionSuite } from "@/hooks/use-regression-suite";
import { useWorkflow } from "@/hooks/use-workflow";
import { appConfig } from "@/lib/config";
import { diffConfigurations, summarizeChanges } from "@/lib/config-diff";
import { formatDateTime } from "@/lib/utils";
import { validateRetest } from "@/lib/validation";
import { configurationService, publishingService, simulationService } from "@/services";
import type { AgentConfiguration, SimulationRun, ValidationCheck } from "@/types";
import { ResponseComparison } from "./response-comparison";
import { RegressionTable } from "./regression-table";

function CheckRow({ check }: { check: ValidationCheck }) {
  const Icon = check.result === "pass" ? CheckCircle2 : check.result === "fail" ? XCircle : CircleHelp;
  const color = check.result === "pass" ? "text-emerald-600" : check.result === "fail" ? "text-red-600" : "text-amber-600";
  return (
    <li className="flex gap-2.5 py-2">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} />
      <div className="min-w-0">
        <p className="text-sm font-medium text-neutral-900">{check.label} {check.result === "manual" && <Badge tone="warning">Trainer review</Badge>}</p>
        <p className="text-xs text-neutral-600">{check.detail}</p>
      </div>
    </li>
  );
}

export function ValidationPublishing({ ticketId }: { ticketId: string }) {
  const toast = useToast();
  const { state, draft, activeConfiguration, getTicket, failedEntries } = useWorkflow();
  const ticket = ticketId === "sandbox" ? null : getTicket(ticketId);
  const evaluation = failedEntries.find((f) => f.ticket.ticketId === ticketId)?.evaluation ?? null;
  const suite = useRegressionSuite();
  const [retesting, setRetesting] = useState(false);
  const [localRun, setLocalRun] = useState<SimulationRun | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [approved, setApproved] = useState<AgentConfiguration | null>(null);

  const base = useMemo(
    () => state.configurations.find((c) => c.version === draft?.basedOnVersion) ?? activeConfiguration,
    [state.configurations, draft?.basedOnVersion, activeConfiguration],
  );
  const changes = useMemo(() => (draft ? diffConfigurations(base, draft) : []), [base, draft]);

  // Latest stored retest of the original question for this draft.
  const retest =
    localRun ??
    (ticket && draft
      ? state.simulationRuns.find((r) => r.ticketId === ticket.ticketId && r.configurationId === draft.configurationId && r.input.trim() === ticket.question.trim()) ?? null
      : null);
  const stale = Boolean(retest && draft && retest.ranAt < draft.updatedAt);
  const checks = useMemo(
    () => (ticket && retest && draft ? validateRetest({ ticket, evaluation, previous: ticket.aiResponse, next: retest.response, configuration: draft }) : []),
    [ticket, retest, draft, evaluation],
  );
  const failing = checks.filter((c) => c.result === "fail").length + (suite.results?.filter((r) => r.status === "fail").length ?? 0);

  if (approved) {
    const linked = state.evaluations.filter((e) => approved.linkedEvaluationIds.includes(e.evaluationId));
    return (
      <div className="mx-auto max-w-3xl space-y-5 px-6 py-8">
        <WorkflowStepper current={8} />
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-semibold text-neutral-900">Configuration v{approved.version} approved</h1>
          <p className="mt-1 text-sm text-neutral-600">Recorded and marked as approved in the <strong>mock environment</strong>.</p>
          <dl className="mx-auto mt-6 max-w-md space-y-2 rounded-md bg-neutral-50 p-4 text-left text-sm">
            <div className="flex justify-between gap-4"><dt className="text-neutral-500">Version</dt><dd className="font-semibold">v{approved.version} (based on v{approved.basedOnVersion})</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-neutral-500">Approved by</dt><dd>{approved.approvedBy}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-neutral-500">Linked feedback</dt><dd>{linked.map((e) => e.ticketId).join(", ") || "None"}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-neutral-500">Approved at</dt><dd>{formatDateTime(approved.updatedAt)}</dd></div>
          </dl>
          <p className="mx-auto mt-5 max-w-lg rounded-md border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            No production AI agent has been updated. Publishing to a live agent will be implemented when the agent integration layer exists.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/supervisor" className="inline-flex h-9 items-center rounded-md bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">Back to AI Supervisor</Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!draft) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-8">
        <Card>
          <EmptyState
            title="No draft configuration in progress"
            description={`v${activeConfiguration.version} is active. Open the playground to start a new draft.`}
            action={<Link href={`/trainer/playground/${ticketId}`} className="text-sm font-semibold text-brand-600">Open playground →</Link>}
          />
        </Card>
      </div>
    );
  }

  const changeSummary =
    summary ?? `${summarizeChanges(changes)}${evaluation ? ` Addresses supervisor feedback on ${evaluation.ticketId} (${evaluation.failureReason}).` : ""}`;
  const retestReady = ticket ? Boolean(retest && !stale) : Boolean(suite.results);

  const runRetest = async () => {
    if (!ticket) return;
    setRetesting(true);
    try {
      const run = await simulationService.run({ input: ticket.question, ticketId: ticket.ticketId, target: "draft" });
      if (evaluation) await configurationService.linkEvaluation(evaluation.evaluationId);
      setLocalRun(run);
    } finally {
      setRetesting(false);
    }
  };

  const approve = async () => {
    if (failing > 0 && !window.confirm(`${failing} validation check(s) are failing. Approve anyway?`)) return;
    const result = await publishingService.approveDraft({ changeSummary, approver: appConfig.reviewerName });
    setApproved(result);
    toast({ tone: "success", title: `Configuration v${result.version} approved`, description: "Recorded in the mock environment." });
  };

  const saveDraft = async () => {
    const saved = await publishingService.saveDraft({ changeSummary, author: appConfig.reviewerName });
    toast({ tone: "info", title: `Draft v${saved.version} saved`, description: "You can continue editing in the playground." });
  };

  const reject = async () => {
    if (!window.confirm(`Reject draft v${draft.version}? The draft will be discarded and recorded as rejected.`)) return;
    const rejected = await publishingService.rejectDraft({ reason: changeSummary, reviewer: appConfig.reviewerName });
    toast({ tone: "danger", title: `Draft v${rejected.version} rejected`, description: `v${activeConfiguration.version} remains active.` });
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-5 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={`/trainer/playground/${ticketId}`} className="flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"><ArrowLeft className="h-4 w-4" /> Playground</Link>
          <span className="text-neutral-300">/</span>
          <h1 className="text-lg font-semibold text-neutral-900">Validate & publish · Draft v{draft.version}</h1>
          {ticket && <Badge tone="brand">{ticket.ticketId}</Badge>}
        </div>
        <WorkflowStepper current={retestReady ? 7 : 6} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <div className="min-w-0 space-y-5">
          {ticket ? (
            <Card>
              <CardHeader
                icon={<GitCompare className="h-4 w-4" />}
                title="Retest the original failed ticket"
                description={`Re-runs “${ticket.title}” with draft v${draft.version} and compares it with the response that was failed.`}
                actions={
                  <Button onClick={runRetest} disabled={retesting}>
                    {retesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />} {retest ? "Re-run" : "Run"} original ticket
                  </Button>
                }
              />
              <CardBody>
                {retesting && <p className="flex items-center gap-2 text-sm text-neutral-500"><Loader2 className="h-4 w-4 animate-spin" /> Simulating response with draft v{draft.version}…</p>}
                {!retesting && retest && (
                  <div className="space-y-3">
                    {stale && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900">The draft changed after this run ({formatDateTime(retest.ranAt)}). Re-run to validate the latest configuration.</p>}
                    <ResponseComparison
                      before={ticket.aiResponse}
                      after={retest.response}
                      beforeLabel={`Before · v${ticket.aiResponse.trace?.configurationVersion} (failed)`}
                      afterLabel={`After · draft v${retest.configurationVersion} (simulated)`}
                    />
                  </div>
                )}
                {!retesting && !retest && <p className="text-sm text-neutral-500">Run the original ticket to compare the old and new responses.</p>}
              </CardBody>
            </Card>
          ) : (
            <Card><CardBody><p className="text-sm text-neutral-600">Sandbox draft – no failed ticket is linked. Run the regression suite below before approving.</p></CardBody></Card>
          )}

          <Card>
            <CardHeader
              icon={<ClipboardCheck className="h-4 w-4" />}
              title="Test scenarios (regression)"
              description={`Runs each scenario against active v${activeConfiguration.version} and draft v${draft.version} to make sure other scenarios are not damaged.`}
              actions={
                <Button variant="secondary" onClick={() => suite.run()} disabled={suite.running}>
                  {suite.running ? <Loader2 className="h-4 w-4 animate-spin" /> : <PlayCircle className="h-4 w-4" />} Run regression suite
                </Button>
              }
            />
            <CardBody>{suite.results ? <RegressionTable results={suite.results} /> : <p className="text-sm text-neutral-500">Not run yet.</p>}</CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader icon={<ShieldCheck className="h-4 w-4" />} title="Validation checks" />
            <CardBody className="py-2">
              {checks.length ? (
                <ul className="divide-y divide-neutral-100">{checks.map((c) => <CheckRow key={c.checkId} check={c} />)}</ul>
              ) : (
                <p className="py-2 text-sm text-neutral-500">{ticket ? "Run the original ticket to evaluate the checks." : "Checks are based on the regression suite for sandbox drafts."}</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Configuration changes" description={`Draft v${draft.version} compared with v${base.version}`} />
            <CardBody>
              {changes.length ? (
                <ul className="space-y-1.5 text-sm">
                  {changes.map((c, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Badge tone={c.kind === "added" ? "success" : c.kind === "removed" ? "danger" : "warning"}>{c.kind}</Badge>
                      <span className="text-neutral-500">{c.area}</span>
                      <span className="font-medium text-neutral-800">{c.label}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-neutral-500">No changes yet.</p>
              )}
            </CardBody>
          </Card>

          <Card className="border-brand-200">
            <CardHeader icon={<Rocket className="h-4 w-4" />} title="Sign-off" description="Approval records a new configuration version in the mock environment only." />
            <CardBody className="space-y-4">
              <Field label="Change summary" hint="Stored with the configuration version.">
                <TextArea rows={4} value={changeSummary} onChange={(e) => setSummary(e.target.value)} />
              </Field>
              {evaluation && (
                <div className="rounded-md bg-neutral-50 p-3 text-xs">
                  <p className="font-semibold text-neutral-700">Associated supervisor feedback</p>
                  <p className="mt-1 text-neutral-600">{evaluation.ticketId} · {evaluation.failureReason}: “{evaluation.feedback}”</p>
                </div>
              )}
              {!retestReady && <p className="text-xs text-amber-800">{ticket ? "Run the original ticket against the latest draft to enable approval." : "Run the regression suite to enable approval."}</p>}
              <div className="flex flex-col gap-2">
                <Button variant="success" size="lg" onClick={approve} disabled={!retestReady || !changes.length}>
                  <CheckCircle2 className="h-4 w-4" /> APPROVE CHANGES
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={saveDraft}><Save className="h-4 w-4" /> Save as draft</Button>
                  <Button variant="outline-danger" onClick={reject}><XCircle className="h-4 w-4" /> Reject changes</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
