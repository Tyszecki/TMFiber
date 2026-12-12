/**
 * Customer list of the admin panel. One row per e-mail address, merged from three sources:
 * accounts (profiles), orders (also guest orders) and wholesale enquiries (rfq_requests).
 * Pure functions – loading happens in customers.server.ts.
 */
import {
  amountMinor,
  countryCode,
  inDateRange,
  isoDate,
  oneOf,
  pageNumber,
  sku as skuParam,
  str,
  type RawParams,
} from "./list-params";

export type Currency = "PLN" | "EUR";

export type ProfileIn = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  company_name: string | null;
  vat_id: string | null;
  customer_type: "consumer" | "business";
  role: "customer" | "admin";
  created_at: string;
  anonymized_at?: string | null;
};

export type OrderIn = {
  id: string;
  user_id: string | null;
  email: string;
  phone: string | null;
  company_name: string | null;
  customer_type: "consumer" | "business";
  shipping_country: string;
  payment_status: string;
  currency: Currency;
  total_gross: number;
  amount_refunded: number;
  created_at: string;
  items: { sku: string; qty: number }[];
};

export type RfqIn = {
  id: string;
  email: string;
  company_name: string;
  contact_name: string;
  phone: string | null;
  country: string;
  vat_id: string | null;
  status: string;
  created_at: string;
  items: { sku?: string; qty?: number }[];
};

export type CustomerRow = {
  key: string;
  email: string;
  profileId: string | null;
  name: string;
  company: string;
  phone: string;
  vatId: string;
  customerType: "consumer" | "business";
  role: "customer" | "admin" | null;
  country: string;
  signupAt: string | null;
  firstSeenAt: string;
  lastOrderAt: string | null;
  lastRfqAt: string | null;
  lastActivityAt: string;
  ordersCount: number;
  paidOrdersCount: number;
  /** Paid amount minus refunds, gross, minor units. */
  spent: Record<Currency, number>;
  /** SKUs from paid orders. */
  bought: string[];
  /** SKUs from wholesale enquiries. */
  asked: string[];
  rfqCount: number;
  openRfqCount: number;
  orderDates: string[];
  rfqDates: string[];
};

const PAID = new Set(["paid", "partially_refunded"]);

const max = (a: string | null, b: string | null) => (!a ? b : !b ? a : a > b ? a : b);
const min = (a: string | null, b: string | null) => (!a ? b : !b ? a : a < b ? a : b);

export function buildCustomers(profiles: ProfileIn[], orders: OrderIn[], rfqs: RfqIn[]): CustomerRow[] {
  const rows = new Map<string, CustomerRow>();
  const byProfile = new Map<string, string>();

  const get = (email: string | null, fallbackKey: string): CustomerRow => {
    const key = email ? email.trim().toLowerCase() : fallbackKey;
    let row = rows.get(key);
    if (!row) {
      row = {
        key,
        email: email?.trim() ?? "",
        profileId: null,
        name: "",
        company: "",
        phone: "",
        vatId: "",
        customerType: "consumer",
        role: null,
        country: "",
        signupAt: null,
        firstSeenAt: "",
        lastOrderAt: null,
        lastRfqAt: null,
        lastActivityAt: "",
        ordersCount: 0,
        paidOrdersCount: 0,
        spent: { PLN: 0, EUR: 0 },
        bought: [],
        asked: [],
        rfqCount: 0,
        openRfqCount: 0,
        orderDates: [],
        rfqDates: [],
      };
      rows.set(key, row);
    }
    return row;
  };
  const touch = (row: CustomerRow, at: string) => {
    row.firstSeenAt = min(row.firstSeenAt || null, at) ?? at;
    row.lastActivityAt = max(row.lastActivityAt || null, at) ?? at;
  };

  for (const p of profiles) {
    if (p.anonymized_at) continue;
    const row = get(p.email, `profile:${p.id}`);
    row.profileId = p.id;
    row.role = p.role;
    row.signupAt = p.created_at;
    row.name = p.full_name ?? row.name;
    row.company = p.company_name ?? row.company;
    row.phone = p.phone ?? row.phone;
    row.vatId = p.vat_id ?? row.vatId;
    row.customerType = p.customer_type;
    byProfile.set(p.id, row.key);
    touch(row, p.created_at);
  }

  // Newest first, so contact data from the latest order/enquiry fills the gaps.
  for (const o of [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const linked = o.user_id ? byProfile.get(o.user_id) : undefined;
    const row = linked ? rows.get(linked)! : get(o.email, `order:${o.id}`);
    if (!row.email) row.email = o.email;
    row.ordersCount += 1;
    row.orderDates.push(o.created_at);
    row.lastOrderAt = max(row.lastOrderAt, o.created_at);
    if (!row.company && o.company_name) row.company = o.company_name;
    if (!row.phone && o.phone) row.phone = o.phone;
    if (!row.country) row.country = o.shipping_country;
    if (!row.profileId) row.customerType = row.ordersCount === 1 ? o.customer_type : row.customerType;
    if (PAID.has(o.payment_status)) {
      row.paidOrdersCount += 1;
      row.spent[o.currency] += Math.max(0, o.total_gross - o.amount_refunded);
      for (const i of o.items) if (!row.bought.includes(i.sku)) row.bought.push(i.sku);
    }
    touch(row, o.created_at);
  }

  for (const r of [...rfqs].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    const row = get(r.email, `rfq:${r.id}`);
    row.rfqCount += 1;
    if (r.status === "new" || r.status === "quoted") row.openRfqCount += 1;
    row.rfqDates.push(r.created_at);
    row.lastRfqAt = max(row.lastRfqAt, r.created_at);
    if (!row.company) row.company = r.company_name;
    if (!row.name) row.name = r.contact_name;
    if (!row.phone && r.phone) row.phone = r.phone;
    if (!row.vatId && r.vat_id) row.vatId = r.vat_id;
    if (!row.country) row.country = r.country;
    if (!row.profileId && row.ordersCount === 0) row.customerType = "business";
    for (const i of r.items) if (i.sku && !row.asked.includes(i.sku)) row.asked.push(i.sku);
    touch(row, r.created_at);
  }

  for (const row of rows.values()) {
    row.bought.sort();
    row.asked.sort();
  }
  return [...rows.values()];
}

// ---------------------------------------------------------------------------
// Filters
// ---------------------------------------------------------------------------

export const CUSTOMER_SOURCES = ["account", "buyers", "guest", "rfq", "none"] as const;
export const CUSTOMER_DATE_FIELDS = ["activity", "signup", "order", "rfq"] as const;
export const CUSTOMER_SORTS = ["activity", "spent", "orders", "rfq", "signup", "email"] as const;
export const PRODUCT_SCOPES = ["any", "bought", "asked"] as const;

export type CustomerFilters = {
  q: string;
  product?: string;
  productScope: (typeof PRODUCT_SCOPES)[number];
  currency: Currency;
  minSpent?: number;
  maxSpent?: number;
  type?: "consumer" | "business";
  source?: (typeof CUSTOMER_SOURCES)[number];
  admins: boolean;
  country?: string;
  dateField: (typeof CUSTOMER_DATE_FIELDS)[number];
  from?: string;
  to?: string;
  sort: (typeof CUSTOMER_SORTS)[number];
  dir: "asc" | "desc";
  page: number;
};

export function parseCustomerFilters(params: RawParams): CustomerFilters {
  return {
    q: str(params, "q", 80),
    product: skuParam(params),
    productScope: oneOf(params, "scope", PRODUCT_SCOPES) ?? "any",
    currency: oneOf(params, "currency", ["PLN", "EUR"] as const) ?? "PLN",
    minSpent: amountMinor(params, "min"),
    maxSpent: amountMinor(params, "max"),
    type: oneOf(params, "type", ["consumer", "business"] as const),
    source: oneOf(params, "source", CUSTOMER_SOURCES),
    admins: str(params, "admins") === "1",
    country: countryCode(params),
    dateField: oneOf(params, "dateField", CUSTOMER_DATE_FIELDS) ?? "activity",
    from: isoDate(params, "from"),
    to: isoDate(params, "to"),
    sort: oneOf(params, "sort", CUSTOMER_SORTS) ?? "activity",
    dir: oneOf(params, "dir", ["asc", "desc"] as const) ?? "desc",
    page: pageNumber(params),
  };
}

/** Filter values as query params (for links: pagination, sorting, CSV). Page is left out. */
export function customerFilterQuery(f: CustomerFilters): Record<string, string | undefined> {
  return {
    q: f.q || undefined,
    product: f.product,
    scope: f.productScope === "any" ? undefined : f.productScope,
    currency: f.currency === "PLN" ? undefined : f.currency,
    min: f.minSpent !== undefined ? (f.minSpent / 100).toString() : undefined,
    max: f.maxSpent !== undefined ? (f.maxSpent / 100).toString() : undefined,
    type: f.type,
    source: f.source,
    admins: f.admins ? "1" : undefined,
    country: f.country,
    dateField: f.dateField === "activity" ? undefined : f.dateField,
    from: f.from,
    to: f.to,
    sort: f.sort === "activity" ? undefined : f.sort,
    dir: f.dir === "desc" ? undefined : f.dir,
  };
}

function matchesText(row: CustomerRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  const digits = q.replace(/\D/g, "");
  const hay = [row.email, row.name, row.company, row.vatId, row.country].join(" ").toLowerCase();
  if (hay.includes(needle)) return true;
  // Phone numbers: compare digits only, so "+48 600 100 200" matches "600100200".
  return digits.length >= 4 && row.phone.replace(/\D/g, "").includes(digits);
}

function matchesDate(row: CustomerRow, f: CustomerFilters): boolean {
  if (!f.from && !f.to) return true;
  switch (f.dateField) {
    case "signup":
      return inDateRange(row.signupAt, f.from, f.to);
    case "order":
      return row.orderDates.some((d) => inDateRange(d, f.from, f.to));
    case "rfq":
      return row.rfqDates.some((d) => inDateRange(d, f.from, f.to));
    default:
      return inDateRange(row.lastActivityAt, f.from, f.to);
  }
}

function matchesSource(row: CustomerRow, source: CustomerFilters["source"]): boolean {
  switch (source) {
    case "account":
      return row.profileId !== null;
    case "buyers":
      return row.paidOrdersCount > 0;
    case "guest":
      return row.profileId === null && row.ordersCount > 0;
    case "rfq":
      return row.rfqCount > 0;
    case "none":
      return row.ordersCount === 0 && row.rfqCount === 0;
    default:
      return true;
  }
}

export function filterCustomers(rows: CustomerRow[], f: CustomerFilters): CustomerRow[] {
  return rows.filter((row) => {
    if (!matchesText(row, f.q)) return false;
    if (f.product) {
      const p = f.product.toLowerCase();
      const bought = row.bought.some((s) => s.toLowerCase() === p);
      const asked = row.asked.some((s) => s.toLowerCase() === p);
      if (f.productScope === "bought" ? !bought : f.productScope === "asked" ? !asked : !bought && !asked) return false;
    }
    if (f.minSpent !== undefined && row.spent[f.currency] < f.minSpent) return false;
    if (f.maxSpent !== undefined && row.spent[f.currency] > f.maxSpent) return false;
    if (f.type && row.customerType !== f.type) return false;
    if (!matchesSource(row, f.source)) return false;
    if (f.admins && row.role !== "admin") return false;
    if (f.country && row.country !== f.country) return false;
    return matchesDate(row, f);
  });
}

export function sortCustomers(rows: CustomerRow[], f: Pick<CustomerFilters, "sort" | "dir" | "currency">): CustomerRow[] {
  const sign = f.dir === "asc" ? 1 : -1;
  const value = (r: CustomerRow): string | number => {
    switch (f.sort) {
      case "spent":
        return r.spent[f.currency];
      case "orders":
        return r.ordersCount;
      case "rfq":
        return r.rfqCount;
      case "signup":
        return r.signupAt ?? "";
      case "email":
        return r.email.toLowerCase();
      default:
        return r.lastActivityAt;
    }
  };
  return [...rows].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    const cmp = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb));
    return cmp !== 0 ? cmp * sign : b.lastActivityAt.localeCompare(a.lastActivityAt);
  });
}

export function customersCsvRows(rows: CustomerRow[]) {
  const money = (n: number) => (n / 100).toFixed(2);
  return [
    [
      "E-mail", "Imię i nazwisko", "Firma", "Telefon", "NIP/VAT", "Typ", "Kraj", "Konto", "Rola", "Konto od",
      "Zamówienia", "Opłacone", "Wydano PLN", "Wydano EUR", "Kupione produkty", "Zapytania", "Produkty z zapytań",
      "Ostatnie zamówienie", "Ostatnie zapytanie", "Ostatnia aktywność",
    ],
    ...rows.map((r) => [
      r.email, r.name, r.company, r.phone, r.vatId, r.customerType === "business" ? "firma" : "osoba prywatna", r.country,
      r.profileId ? "tak" : "nie", r.role ?? "", r.signupAt?.slice(0, 10) ?? "",
      r.ordersCount, r.paidOrdersCount, money(r.spent.PLN), money(r.spent.EUR), r.bought.join(", "), r.rfqCount, r.asked.join(", "),
      r.lastOrderAt?.slice(0, 10) ?? "", r.lastRfqAt?.slice(0, 10) ?? "", r.lastActivityAt.slice(0, 10),
    ]),
  ];
}
