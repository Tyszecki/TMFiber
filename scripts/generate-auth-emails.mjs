// Generates branded Supabase Auth e-mail templates (supabase/templates/*.html).
// Paste each file into Supabase → Authentication → Emails → Templates.
// Language is picked from user metadata `locale` (set at sign-up); uk/pl, otherwise English.
// printf turns a missing locale into "<nil>" so `eq` never compares nil with a string.
import { writeFileSync } from "node:fs";

const SITE = "https://www.tmfiber.pl";
// Dark theme matching the site (docs/design.md). Images are JPEGs with the background baked in,
// so clients that block transparency or force dark mode still show them correctly.
const c = {
  page: "#14171A", // graphite-950
  card: "#1E2224", // graphite-900
  border: "#3A4044", // graphite-700
  title: "#E9E4D6", // bone-100
  text: "#B9B29C", // bone-300
  accent: "#C8B27A", // sand-400 (primary button)
  link: "#D9C89D", // sand-300
  olive: "#A3AD72", // olive-300
  ink: "#1E2224",
};
const font = "'IBM Plex Sans','Segoe UI',Arial,sans-serif";
const mono = "'IBM Plex Mono',Consolas,'Courier New',monospace";

const texts = {
  confirmation: {
    subject: "TMFiber – potwierdzenie konta / account confirmation",
    pl: { title: "Potwierdzenie konta", body: "Dziękujemy za założenie konta w sklepie TMFiber. Aby je aktywować, prosimy potwierdzić adres e-mail.", button: "Potwierdzam adres e-mail", ignore: "Jeśli to nie Państwo zakładali konto, prosimy zignorować tę wiadomość." },
    uk: { title: "Підтвердження облікового запису", body: "Дякуємо за реєстрацію в магазині TMFiber. Щоб активувати обліковий запис, підтвердьте, будь ласка, адресу електронної пошти.", button: "Підтвердити адресу", ignore: "Якщо ви не реєструвалися, просто проігноруйте цей лист." },
    en: { title: "Account confirmation", body: "Thank you for creating an account in the TMFiber shop. Please confirm your e-mail address to activate it.", button: "Confirm e-mail address", ignore: "If you did not create an account, please ignore this message." },
  },
  recovery: {
    subject: "TMFiber – zmiana hasła / password reset",
    pl: { title: "Zmiana hasła", body: "Otrzymaliśmy prośbę o ustawienie nowego hasła do konta w sklepie TMFiber.", button: "Ustaw nowe hasło", ignore: "Jeśli to nie Państwo prosili o zmianę hasła, prosimy zignorować tę wiadomość. Dotychczasowe hasło pozostaje bez zmian." },
    uk: { title: "Зміна пароля", body: "Ми отримали запит на встановлення нового пароля до облікового запису в магазині TMFiber.", button: "Встановити новий пароль", ignore: "Якщо ви не надсилали такого запиту, проігноруйте цей лист. Поточний пароль залишається без змін." },
    en: { title: "Password reset", body: "We received a request to set a new password for your TMFiber shop account.", button: "Set a new password", ignore: "If you did not request this, please ignore this message. Your current password stays unchanged." },
  },
  magic_link: {
    subject: "TMFiber – link do logowania / sign-in link",
    pl: { title: "Logowanie do sklepu", body: "Poniższy link pozwala zalogować się do konta w sklepie TMFiber bez hasła. Link jest jednorazowy i ważny przez ograniczony czas.", button: "Zaloguj się", ignore: "Jeśli to nie Państwo prosili o link, prosimy zignorować tę wiadomość." },
    uk: { title: "Вхід до магазину", body: "Це посилання дозволяє увійти до облікового запису в магазині TMFiber без пароля. Посилання одноразове та діє обмежений час.", button: "Увійти", ignore: "Якщо ви не запитували посилання, проігноруйте цей лист." },
    en: { title: "Sign in to the shop", body: "Use the link below to sign in to your TMFiber shop account without a password. The link can be used once and expires after a short time.", button: "Sign in", ignore: "If you did not request this link, please ignore this message." },
  },
  email_change: {
    subject: "TMFiber – zmiana adresu e-mail / e-mail change",
    pl: { title: "Zmiana adresu e-mail", body: "Prosimy potwierdzić zmianę adresu e-mail konta w sklepie TMFiber z {{ .Email }} na {{ .NewEmail }}.", button: "Potwierdzam zmianę", ignore: "Jeśli to nie Państwo zmieniali adres, prosimy zignorować tę wiadomość." },
    uk: { title: "Зміна адреси електронної пошти", body: "Підтвердьте, будь ласка, зміну адреси облікового запису в магазині TMFiber з {{ .Email }} на {{ .NewEmail }}.", button: "Підтвердити зміну", ignore: "Якщо ви не змінювали адресу, проігноруйте цей лист." },
    en: { title: "E-mail address change", body: "Please confirm changing the e-mail address of your TMFiber shop account from {{ .Email }} to {{ .NewEmail }}.", button: "Confirm the change", ignore: "If you did not request this, please ignore this message." },
  },
};
const footer = {
  pl: "Wiadomość wysłana automatycznie, prosimy na nią nie odpowiadać.",
  uk: "Лист надіслано автоматично, будь ласка, не відповідайте на нього.",
  en: "This message was sent automatically, please do not reply.",
};
const fallback = { pl: "Jeśli przycisk nie działa, prosimy skopiować ten adres do przeglądarki:", uk: "Якщо кнопка не працює, скопіюйте цю адресу в браузер:", en: "If the button does not work, copy this address into your browser:" };
const promo = {
  pl: { label: "ŁĄCZNOŚĆ ŚWIATŁOWODOWA // 1–90 KM", text: "Szpule światłowodowe od 1 do 90 km, obudowy Spool Case oraz moduły pokładowe i naziemne do sterowania bezzałogowcami.", link: "Zobacz szpule", path: "/pl/sklep" },
  uk: { label: "ОПТОВОЛОКОННИЙ ЗВ'ЯЗОК // 1–90 КМ", text: "Оптоволоконні котушки від 1 до 90 км, корпуси Spool Case, а також бортові та наземні модулі для керування безпілотниками.", link: "Переглянути котушки", path: "/uk/mahazyn" },
  en: { label: "FIBRE-OPTIC LINK // 1–90 KM", text: "Fibre-optic spools from 1 to 90 km, Spool Case housings, and air and ground modules for controlling unmanned vehicles.", link: "See the spools", path: "/en/shop" },
};

function block(lang, t) {
  const p = promo[lang];
  return `<tr><td style="padding:32px 32px 8px">
<p style="font-family:${mono};font-size:11px;letter-spacing:0.12em;color:${c.olive};margin:0 0 10px">TMFIBER // ${t.title.toUpperCase()}</p>
<h1 style="font-size:24px;line-height:1.3;font-weight:600;margin:0 0 14px;color:${c.title}">${t.title}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 26px;color:${c.text}">${t.body}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${c.accent};border-radius:4px">
<a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 26px;font-size:14px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${c.ink};text-decoration:none">${t.button}</a>
</td></tr></table>
<p style="font-size:13px;line-height:1.5;margin:26px 0 4px;color:${c.text}">${fallback[lang]}</p>
<p style="font-size:12px;line-height:1.5;margin:0 0 18px;word-break:break-all"><a href="{{ .ConfirmationURL }}" style="color:${c.link}">{{ .ConfirmationURL }}</a></p>
<p style="font-size:13px;line-height:1.5;margin:0 0 24px;color:${c.text}">${t.ignore}</p>
</td></tr>
<tr><td style="padding:0 32px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ${c.border};border-radius:4px"><tr>
<td width="96" valign="middle" style="padding:12px 0 12px 16px"><a href="${SITE}${p.path}"><img src="${SITE}/email/spool-case.jpg" alt="Spool Case by TMFiber" width="80" height="167" style="display:block;border:0"></a></td>
<td valign="middle" style="padding:16px 20px">
<p style="font-family:${mono};font-size:11px;letter-spacing:0.12em;color:${c.olive};margin:0 0 8px">${p.label}</p>
<p style="font-size:14px;line-height:1.55;color:${c.title};margin:0 0 12px">${p.text}</p>
<a href="${SITE}${p.path}" style="font-size:14px;font-weight:600;color:${c.link};text-decoration:underline">${p.link}</a>
</td></tr></table>
</td></tr>`;
}

function page(t) {
  const content = `{{ $lang := printf "%v" .Data.locale }}{{ if eq $lang "pl" }}
${block("pl", t.pl)}
{{ else if eq $lang "uk" }}
${block("uk", t.uk)}
{{ else }}
${block("en", t.en)}
{{ end }}`;
  const foot = `{{ $lang := printf "%v" .Data.locale }}{{ if eq $lang "pl" }}${footer.pl}{{ else if eq $lang "uk" }}${footer.uk}{{ else }}${footer.en}{{ end }}`;
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>
<body style="margin:0;padding:24px 0;background:${c.page};font-family:${font}" bgcolor="${c.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${c.page}"><tr><td align="center" style="padding:0 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" bgcolor="${c.card}" style="max-width:600px;width:100%;background:${c.card};border:1px solid ${c.border};border-radius:4px">
<tr><td align="center" bgcolor="${c.page}" style="padding:28px 24px 24px;background:${c.page};border-bottom:1px solid ${c.border};border-radius:4px 4px 0 0">
<a href="${SITE}"><img src="${SITE}/email/logo.jpg" alt="TMFiber – Precision Fiber Solutions" width="360" height="134" style="display:block;border:0;max-width:100%;height:auto"></a>
</td></tr>
${content}
<tr><td style="padding:18px 32px;border-top:1px solid ${c.border};font-size:12px;line-height:1.6;color:${c.text}">
<a href="${SITE}" style="color:${c.link};text-decoration:none;font-weight:600">www.tmfiber.pl</a><br>
${foot}
</td></tr>
</table>
</td></tr></table>
</body>
</html>
`;
}

for (const [name, t] of Object.entries(texts)) {
  writeFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), page(t));
}
writeFileSync(
  new URL("../supabase/templates/subjects.json", import.meta.url),
  JSON.stringify(Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.subject])), null, 2) + "\n",
);
