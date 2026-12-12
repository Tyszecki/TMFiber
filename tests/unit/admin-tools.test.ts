import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/admin/csv";
import { amountMinor, inDateRange, isoDate, paginate, queryString, safeIlike } from "@/lib/admin/list-params";
import { dayAfter, parseOrderFilters } from "@/lib/admin/orders-list";
import { parseRfqFilters } from "@/lib/admin/rfq-list";
import { roleChangeProblem } from "@/lib/admin/roles";

describe("admin list helpers", () => {
  it("parses amounts, dates and pages safely", () => {
    expect(amountMinor({ a: "1 200,50" }, "a")).toBe(120050);
    expect(amountMinor({ a: "-5" }, "a")).toBeUndefined();
    expect(isoDate({ d: "2026-12-01" }, "d")).toBe("2026-12-01");
    expect(isoDate({ d: "01.12.2026" }, "d")).toBeUndefined();
    expect(inDateRange("2026-12-01T23:00:00Z", "2026-12-01", "2026-12-01")).toBe(true);
    expect(inDateRange(null, "2026-12-01")).toBe(false);
    expect(paginate([1, 2, 3], 9, 2)).toEqual({ rows: [3], page: 2, pages: 2, total: 3 });
    expect(queryString({ a: "1", b: "", c: undefined })).toBe("?a=1");
    expect(dayAfter("2026-12-31")).toBe("2027-01-01T00:00:00.000Z");
  });

  it("strips PostgREST syntax from search text", () => {
    expect(safeIlike("a%b,c(d)*e")).toBe("abcde");
  });

  it("parses order and enquiry filters", () => {
    expect(parseOrderFilters({ status: "paid", country: "pl", product: "SP-10K", min: "10", flagged: "1" })).toMatchObject({ status: "paid", country: "PL", product: "SP-10K", min: 1000, flagged: true });
    expect(parseOrderFilters({ status: "hacked", product: "a,b" })).toMatchObject({ status: undefined, product: undefined });
    expect(parseRfqFilters({ status: "won", sort: "company", dir: "asc" })).toMatchObject({ status: "won", sort: "company", dir: "asc" });
  });

  it("neutralises spreadsheet formulas in CSV", () => {
    const csv = toCsv([["=HYPERLINK(\"x\")", "+48 600", 5, null]]);
    expect(csv).toContain(`"'=HYPERLINK(""x"")";"'+48 600";"5";""`);
  });
});

describe("admin role rules", () => {
  const base = { actorId: "a", targetId: "b", adminCount: 2 } as const;
  it("allows granting to a confirmed account and revoking when another admin remains", () => {
    expect(roleChangeProblem({ ...base, currentRole: "customer", newRole: "admin", emailConfirmed: true })).toBeNull();
    expect(roleChangeProblem({ ...base, currentRole: "admin", newRole: "customer" })).toBeNull();
  });
  it("refuses self-changes, removing the last admin and unconfirmed or deleted accounts", () => {
    expect(roleChangeProblem({ ...base, targetId: "a", currentRole: "admin", newRole: "customer" })).toBe("self");
    expect(roleChangeProblem({ ...base, adminCount: 1, currentRole: "admin", newRole: "customer" })).toBe("last_admin");
    expect(roleChangeProblem({ ...base, currentRole: "customer", newRole: "admin", emailConfirmed: false })).toBe("unconfirmed");
    expect(roleChangeProblem({ ...base, currentRole: "customer", newRole: "admin", anonymized: true })).toBe("anonymized");
    expect(roleChangeProblem({ ...base, currentRole: "admin", newRole: "admin" })).toBe("unchanged");
  });
});
