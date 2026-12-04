"use client";

import { useState } from "react";
import { compareForRegression, type RegressionResult } from "@/lib/validation";
import { TEST_SCENARIOS } from "@/mock-data/tickets";
import { simulationService } from "@/services";

// Runs every test scenario against the active and draft configurations and compares them.
export function useRegressionSuite() {
  const [results, setResults] = useState<RegressionResult[] | null>(null);
  const [running, setRunning] = useState(false);
  const run = async (extra: { testId: string; name: string; input: string }[] = []) => {
    setRunning(true);
    try {
      const tests = [...TEST_SCENARIOS, ...extra];
      const outcomes = await Promise.all(
        tests.map(async (t) => {
          const [baseline, candidate] = await Promise.all([
            simulationService.run({ input: t.input, target: "active", record: false }),
            simulationService.run({ input: t.input, target: "draft", record: false }),
          ]);
          return compareForRegression(t, baseline.response, candidate.response);
        }),
      );
      setResults(outcomes);
      return outcomes;
    } finally {
      setRunning(false);
    }
  };
  return { results, running, run };
}
