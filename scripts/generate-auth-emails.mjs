// Generates branded Supabase Auth e-mail templates (supabase/templates/*.html).
// Paste each file into Supabase → Authentication → Emails → Templates.
// Language is picked from user metadata `locale` (set at sign-up); uk/pl, otherwise English.
// printf turns a missing locale into "<nil>" so `eq` never compares nil with a string.
import { writeFileSync } from "node:fs";

const SITE = "https://www.tmfiber.pl";
const c = { paper: "#F4F1EA", white: "#FFFFFF", ink: "#1E2224", muted: "#4A5054", border: "#D9D4C7", accent: "#8A6512" };
const font = "'IBM Plex Sans','Segoe UI',Arial,sans-serif";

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

function block(lang, t) {
  return `<div lang="${lang}">
<h1 style="font-size:20px;font-weight:600;margin:20px 0 12px;color:${c.ink}">${t.title}</h1>
<p style="font-size:15px;line-height:1.6;margin:0 0 20px;color:${c.ink}">${t.body}</p>
<p style="margin:0 0 20px"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:${c.ink};color:${c.white};font-size:15px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:4px">${t.button}</a></p>
<p style="font-size:13px;line-height:1.5;margin:0 0 4px;color:${c.muted}">${fallback[lang]}</p>
<p style="font-size:12px;line-height:1.5;margin:0 0 16px;word-break:break-all"><a href="{{ .ConfirmationURL }}" style="color:${c.accent}">{{ .ConfirmationURL }}</a></p>
<p style="font-size:13px;line-height:1.5;margin:0;color:${c.muted}">${t.ignore}</p>
</div>
<!--FOOTER:${lang}-->`;
}

function page(t) {
  const parts = (lang) => block(lang, t[lang]);
  const content = `{{ $lang := printf "%v" .Data.locale }}{{ if eq $lang "pl" }}
${parts("pl")}
{{ else if eq $lang "uk" }}
${parts("uk")}
{{ else }}
${parts("en")}
{{ end }}`;
  const foot = `{{ $lang := printf "%v" .Data.locale }}{{ if eq $lang "pl" }}${footer.pl}{{ else if eq $lang "uk" }}${footer.uk}{{ else }}${footer.en}{{ end }}`;
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:24px 0;background:${c.paper};font-family:${font}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${c.white};border:1px solid ${c.border};border-radius:4px">
<tr><td style="padding:16px 28px;background:${c.ink};border-radius:4px 4px 0 0">
<a href="${SITE}"><img src="${SITE}/brand/tmfiber-logo.png" alt="TMFiber" width="180" height="67" style="display:block;border:0"></a>
</td></tr>
<tr><td style="padding:8px 28px 24px">
${content.replace(/\n<!--FOOTER:\w+-->/g, "")}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid ${c.border};font-size:12px;line-height:1.5;color:${c.muted}">
<a href="${SITE}" style="color:${c.muted}">www.tmfiber.pl</a><br>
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
