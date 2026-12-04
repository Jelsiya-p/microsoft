import { AlertTriangle, CheckSquare, Headset, Info } from "lucide-react";
import type { ResponseBlock } from "@/types";

export function ResponseContent({ blocks }: { blocks: ResponseBlock[] }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-neutral-800">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph":
            return <p key={i}>{block.text}</p>;
          case "steps":
            return (
              <div key={i}>
                {block.title && <p className="mb-1.5 font-semibold text-neutral-900">{block.title}</p>}
                <ol className="list-decimal space-y-1 pl-5 marker:font-semibold marker:text-brand-600">
                  {block.items.map((item, j) => <li key={j}>{item}</li>)}
                </ol>
              </div>
            );
          case "checklist":
            return (
              <div key={i} className="rounded-md border border-brand-200 bg-brand-50/60 p-3">
                <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-brand-800"><CheckSquare className="h-4 w-4" /> {block.title}</p>
                <ul className="list-disc space-y-1 pl-5">
                  {block.items.map((item, j) => <li key={j}>{item}</li>)}
                </ul>
              </div>
            );
          case "code":
            return (
              <figure key={i}>
                {block.caption && <figcaption className="mb-1 text-xs font-semibold text-neutral-500">{block.caption}</figcaption>}
                <pre className="overflow-x-auto rounded-md bg-neutral-900 p-3 font-mono text-xs leading-relaxed text-neutral-100"><code>{block.code}</code></pre>
              </figure>
            );
          case "config":
            return (
              <div key={i} className="rounded-md border border-neutral-200">
                <p className="border-b border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs font-semibold text-neutral-600">{block.title}</p>
                <table className="w-full text-xs">
                  <tbody>
                    {block.items.map((item) => (
                      <tr key={item.label} className="border-b border-neutral-100 last:border-0">
                        <td className="px-3 py-1.5 font-mono text-neutral-700">{item.label}</td>
                        <td className="px-3 py-1.5 font-mono text-neutral-900">{item.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "warning":
            return (
              <div key={i} className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p><span className="font-semibold">Security: </span>{block.text}</p>
              </div>
            );
          case "note":
            return (
              <div key={i} className="flex gap-2 rounded-md border border-neutral-200 bg-neutral-50 p-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                <p><span className="font-semibold">{block.title}: </span>{block.text}</p>
              </div>
            );
          case "escalation":
            return (
              <div key={i} className="flex gap-2 rounded-md border border-orange-200 bg-orange-50 p-3 text-orange-900">
                <Headset className="mt-0.5 h-4 w-4 shrink-0" />
                <p><span className="font-semibold">Escalation: </span>{block.text}</p>
              </div>
            );
        }
      })}
    </div>
  );
}
