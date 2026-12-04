import { CheckCircle2, XCircle } from "lucide-react";
import type { RegressionResult } from "@/lib/validation";

export function RegressionTable({ results }: { results: RegressionResult[] }) {
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-xs text-neutral-500">
        <tr className="border-b border-neutral-200">
          <th className="py-2 font-semibold">Scenario</th>
          <th className="py-2 font-semibold">Links (active → draft)</th>
          <th className="py-2 font-semibold">Result</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-100">
        {results.map((r) => (
          <tr key={r.testId}>
            <td className="py-2 font-medium text-neutral-800">{r.name}</td>
            <td className="py-2 text-neutral-600">{r.baselineLinks} → {r.candidateLinks}</td>
            <td className="py-2">
              <span className={r.status === "pass" ? "flex items-center gap-1 text-emerald-700" : "flex items-center gap-1 text-red-700"}>
                {r.status === "pass" ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />} {r.detail}
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
