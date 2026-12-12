/**
 * Excel-friendly CSV (UTF-8 BOM, semicolons, CRLF). Cells that start with a formula character are
 * prefixed with an apostrophe so a spreadsheet does not execute data typed in by customers.
 */
export function toCsv(rows: ReadonlyArray<ReadonlyArray<string | number | null | undefined>>): string {
  const esc = (v: string | number | null | undefined) => {
    let s = v === null || v === undefined ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replaceAll('"', '""')}"`;
  };
  return "﻿" + rows.map((r) => r.map(esc).join(";")).join("\r\n") + "\r\n";
}

export function csvResponse(csv: string, filename: string): Response {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Amount in minor units → "1234.50" (plain, for spreadsheets). */
export function csvMoney(minor: number): string {
  return (minor / 100).toFixed(2);
}
