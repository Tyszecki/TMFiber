import type { SpoolData } from "./thread-home";

export type Group = { from: number; to: number; spools: SpoolData[] };

/** Spools grouped by housing size (same diameter × height), at most four cards. */
export function groupSpools(spools: SpoolData[]): Group[] {
  const groups: Group[] = [];
  for (const sp of [...spools].sort((a, b) => a.km - b.km)) {
    const last = groups.at(-1);
    const same = last && last.spools[0].diameterMm === sp.diameterMm && last.spools[0].heightMm === sp.heightMm;
    if (last && same) {
      last.spools.push(sp);
      last.to = sp.km;
    } else groups.push({ from: sp.km, to: sp.km, spools: [sp] });
  }
  while (groups.length > 4) {
    const b = groups.pop()!;
    const a = groups.at(-1)!;
    a.spools.push(...b.spools);
    a.to = b.to;
  }
  return groups;
}
