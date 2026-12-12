"use client";

import { useId, useRef, useState } from "react";

/**
 * Chart colours for the dark admin surface (graphite-800), validated for colour-blind separation
 * and 3:1 contrast with the dataviz palette checker. Text always uses the UI text colours.
 */
export const SERIES = ["#338ced", "#e76624"] as const;

type Point = { day: string; pageviews: number; visitors: number };

const W = 800;
const H = 260;
const PAD = { top: 16, right: 16, bottom: 28, left: 44 };

function niceMax(v: number) {
  if (v <= 5) return 5;
  const pow = 10 ** Math.floor(Math.log10(v / 4));
  const step = [1, 2, 2.5, 3, 5, 10].map((m) => m * pow).find((s) => s * 4 >= v) ?? 10 * pow;
  return step * 4;
}

/** Daily page views and visitors: two lines on one count axis, crosshair + tooltip on hover. */
export function TrafficChart({
  data,
  labels,
  locale = "pl",
}: {
  data: Point[];
  labels: { pageviews: string; visitors: string; title: string };
  locale?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const n = data.length;
  const max = niceMax(Math.max(1, ...data.map((d) => Math.max(d.pageviews, d.visitors))));
  const x = (i: number) => PAD.left + (n <= 1 ? 0 : (i / (n - 1)) * (W - PAD.left - PAD.right));
  const y = (v: number) => PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const line = (key: "pageviews" | "visitors") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join("");
  const fmtDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const labelEvery = Math.max(1, Math.ceil(n / 8));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box || n === 0) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - PAD.left) / (W - PAD.left - PAD.right)) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  const h = hover !== null ? data[hover] : null;
  const last = data[n - 1];

  return (
    <figure className="relative">
      <div className="mb-3 flex flex-wrap gap-4 text-sm text-bone-300" aria-hidden>
        <span className="inline-flex items-center gap-2"><span className="inline-block h-0.5 w-5 rounded" style={{ background: SERIES[0] }} />{labels.pageviews}</span>
        <span className="inline-flex items-center gap-2"><span className="inline-block h-0.5 w-5 rounded" style={{ background: SERIES[1] }} />{labels.visitors}</span>
      </div>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-labelledby={titleId}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
      >
        <title id={titleId}>{labels.title}</title>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="#3a4044" strokeWidth={1} />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#b9b29c">{t}</text>
          </g>
        ))}
        {data.map((d, i) =>
          (i % labelEvery === 0 && n - 1 - i >= labelEvery / 2) || i === n - 1 ? (
            <text key={d.day} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize={11} fill="#b9b29c">{fmtDay(d.day)}</text>
          ) : null,
        )}
        <path d={line("pageviews")} fill="none" stroke={SERIES[0]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <path d={line("visitors")} fill="none" stroke={SERIES[1]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {last ? (
          <>
            <circle cx={x(n - 1)} cy={y(last.pageviews)} r={4} fill={SERIES[0]} stroke="#2b3033" strokeWidth={2} />
            <circle cx={x(n - 1)} cy={y(last.visitors)} r={4} fill={SERIES[1]} stroke="#2b3033" strokeWidth={2} />
          </>
        ) : null}
        {h && hover !== null ? (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} stroke="#b9b29c" strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(h.pageviews)} r={5} fill={SERIES[0]} stroke="#2b3033" strokeWidth={2} />
            <circle cx={x(hover)} cy={y(h.visitors)} r={5} fill={SERIES[1]} stroke="#2b3033" strokeWidth={2} />
          </g>
        ) : null}
      </svg>
      {h && hover !== null ? (
        <div
          className="pointer-events-none absolute top-8 rounded border border-graphite-700 bg-graphite-950 px-3 py-2 text-xs"
          style={{ left: `${(x(hover) / W) * 100}%`, transform: x(hover) > W / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}
        >
          <p className="mb-1 font-medium text-bone-100">{fmtDay(h.day)}</p>
          <p className="flex items-center gap-2 text-bone-300"><span className="inline-block size-2 rounded-full" style={{ background: SERIES[0] }} />{labels.pageviews}: <span className="font-mono text-bone-100">{h.pageviews}</span></p>
          <p className="flex items-center gap-2 text-bone-300"><span className="inline-block size-2 rounded-full" style={{ background: SERIES[1] }} />{labels.visitors}: <span className="font-mono text-bone-100">{h.visitors}</span></p>
        </div>
      ) : null}
    </figure>
  );
}

/** Horizontal bars for a ranked list (one series, one colour); values printed next to each bar. */
export function BarList({ rows, empty, valueLabel }: { rows: { key: string; label: React.ReactNode; value: number; note?: string }[]; empty: string; valueLabel: string }) {
  if (!rows.length) return <p className="text-sm text-bone-300">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <table className="w-full text-sm">
      <thead className="sr-only"><tr><th>—</th><th>{valueLabel}</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} title={`${r.value} ${valueLabel}`}>
            <td className="w-full py-1 pr-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 rounded-r" style={{ width: `${(r.value / max) * 100}%`, background: SERIES[0], opacity: 0.35 }} aria-hidden />
                <div className="relative truncate px-2 py-1">{r.label}{r.note ? <span className="ml-2 text-xs text-bone-300">{r.note}</span> : null}</div>
              </div>
            </td>
            <td className="py-1 text-right font-mono whitespace-nowrap">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
