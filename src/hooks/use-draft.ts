"use client";

import { useEffect } from "react";
import { configurationService } from "@/services";
import type { AgentConfiguration } from "@/types";
import { useWorkflow } from "./use-workflow";

// Ensures the trainer always works on a draft copy of the active configuration.
export function useDraft() {
  const { draft, activeConfiguration } = useWorkflow();
  useEffect(() => {
    if (!draft) void configurationService.ensureDraft();
  }, [draft]);
  const update = (mutator: (d: AgentConfiguration) => AgentConfiguration) => configurationService.updateDraft(mutator);
  return { draft, activeConfiguration, update };
}
