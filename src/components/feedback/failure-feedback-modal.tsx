"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Select, TextArea, Toggle } from "@/components/ui/form-controls";
import { Modal } from "@/components/ui/modal";
import type { Evaluation, FailureReason } from "@/types";

export const FAILURE_REASONS: FailureReason[] = [
  "Incorrect technical solution",
  "Incomplete troubleshooting steps",
  "Wrong Azure service identification",
  "Incorrect or irrelevant link",
  "Missing self-service action",
  "Poor explanation",
  "Poor tone",
  "Missing security considerations",
  "Hallucinated information",
  "Should have escalated to a human",
  "Other",
];

export interface FailureFeedback {
  failureReason: FailureReason;
  feedback: string;
  badFail: boolean;
}

export function FailureFeedbackModal({
  open,
  ticketId,
  onCancel,
  onConfirm,
  onNextTicket,
}: {
  open: boolean;
  ticketId: string;
  onCancel: () => void;
  onConfirm: (feedback: FailureFeedback) => Promise<Evaluation>;
  onNextTicket: () => void;
}) {
  const [reason, setReason] = useState<FailureReason | "">("");
  const [feedback, setFeedback] = useState("");
  const [badFail, setBadFail] = useState(true);
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<Evaluation | null>(null);

  const valid = reason !== "" && feedback.trim().length > 0;

  const close = () => {
    setReason("");
    setFeedback("");
    setBadFail(true);
    setTouched(false);
    setSaved(null);
    onCancel();
  };

  const submit = async () => {
    setTouched(true);
    if (!valid) return;
    setSubmitting(true);
    try {
      setSaved(await onConfirm({ failureReason: reason as FailureReason, feedback: feedback.trim(), badFail }));
    } finally {
      setSubmitting(false);
    }
  };

  if (saved) {
    return (
      <Modal open={open} onClose={close} title="Failure recorded">
        <div className="flex flex-col items-center py-4 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-600" />
          <p className="mt-3 text-base font-semibold text-neutral-900">Evaluation saved for {ticketId}</p>
          <p className="mt-1 max-w-sm text-sm text-neutral-600">
            {saved.badFail
              ? "The ticket and your feedback were added to the failed evaluation queue and are now available in the AI Trainer."
              : "The failure was recorded but marked as not a training failure, so it will not be sent to the AI Trainer queue."}
          </p>
          <dl className="mt-4 w-full rounded-md bg-neutral-50 p-3 text-left text-xs">
            <div className="flex gap-2"><dt className="w-20 font-semibold text-neutral-500">Reason</dt><dd>{saved.failureReason}</dd></div>
            <div className="mt-1 flex gap-2"><dt className="w-20 font-semibold text-neutral-500">Evaluation</dt><dd className="font-mono">{saved.evaluationId}</dd></div>
          </dl>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {saved.badFail && (
            <Link href={`/trainer/playground/${ticketId}`} className="inline-flex h-9 items-center gap-2 rounded-md bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600">
              <FlaskConical className="h-4 w-4" /> Open in AI Trainer
            </Link>
          )}
          <Button variant="secondary" onClick={() => { close(); onNextTicket(); }}>Load next ticket</Button>
          <Link href="/supervisor" className="inline-flex h-9 items-center rounded-md px-4 text-sm font-semibold text-neutral-700 hover:bg-neutral-100">Back to queue</Link>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Fail comment"
      description={`Explain why the AI response for ${ticketId} should not be sent.`}
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button variant="danger" onClick={submit} disabled={submitting}>CONFIRM FAILURE</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Failure reason" required htmlFor="failure-reason">
          <Select id="failure-reason" value={reason} onChange={(e) => setReason(e.target.value as FailureReason)} aria-invalid={touched && !reason}>
            <option value="">Select a reason…</option>
            {FAILURE_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </Select>
          {touched && !reason && <p className="text-xs text-red-600">Select a failure reason.</p>}
        </Field>
        <Field label="Additional information" required htmlFor="failure-feedback">
          <TextArea
            id="failure-feedback"
            rows={5}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Explain what is wrong and how the AI should improve."
            aria-invalid={touched && !feedback.trim()}
          />
          {touched && !feedback.trim() && <p className="text-xs text-red-600">Describe the problem so the trainer can act on it.</p>}
        </Field>
        <div className="rounded-md border border-neutral-200 p-3">
          <Toggle
            id="bad-fail"
            checked={badFail}
            onChange={setBadFail}
            label="Mark as bad fail"
            description="On: a genuine AI failure that should be used for training. Off: an incorrect evaluation or exceptional case that should not be treated as a training failure."
          />
        </div>
      </div>
    </Modal>
  );
}
