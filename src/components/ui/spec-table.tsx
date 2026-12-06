import { cn } from "@/lib/utils";

export type SpecRow = { label: string; value: string };

/** Two-column specification table: parameter name (sans) / value (mono). */
export function SpecTable({ rows, caption, className }: { rows: SpecRow[]; caption?: string; className?: string }) {
  return (
    <table className={cn("w-full border-collapse text-sm", className)}>
      {caption ? <caption className="tech-label pb-2 text-left">{caption}</caption> : null}
      <tbody>
        {rows.map((row) => (
          <tr key={row.label} className="border-b border-graphite-700 last:border-b-0">
            <th scope="row" className="w-1/2 py-2.5 pr-4 text-left align-top font-normal text-bone-300">
              {row.label}
            </th>
            <td className="py-2.5 align-top font-mono text-bone-100 font-tabular">{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
