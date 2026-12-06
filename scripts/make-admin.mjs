// Grants the admin role to an existing account.
// Usage: npm run make-admin -- email@domena.pl
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
import { createClient } from "@supabase/supabase-js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Podaj adres e-mail: npm run make-admin -- email@domena.pl");
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Brak NEXT_PUBLIC_SUPABASE_URL lub SUPABASE_SERVICE_ROLE_KEY w .env.local");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });

let user = null;
for (let page = 1; page <= 50 && !user; page++) {
  const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
  if (error) {
    console.error("Błąd Supabase:", error.message);
    process.exit(1);
  }
  user = data.users.find((u) => u.email?.toLowerCase() === email) ?? null;
  if (data.users.length < 200) break;
}
if (!user) {
  console.error(`Nie znaleziono konta ${email}. Najpierw zarejestruj się w sklepie i potwierdź e-mail.`);
  process.exit(1);
}
const { error } = await supabase.from("profiles").update({ role: "admin" }).eq("id", user.id);
if (error) {
  console.error("Nie udało się nadać uprawnień:", error.message);
  process.exit(1);
}
await supabase.from("audit_log").insert({ action: "admin_granted", entity_type: "user", entity_id: user.id, details: { email, via: "make-admin" } });
console.log(`Gotowe: ${email} ma teraz uprawnienia administratora. Panel: /pl/admin`);
