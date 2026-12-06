// Merges a JSON file with message namespaces into messages/{locale}.json.
// "EmailsExtra" is deep-merged into "Emails". Usage: node scripts/merge-messages.mjs <file> <locale>
import { readFileSync, writeFileSync } from "node:fs";

const [file, locale] = process.argv.slice(2);
const add = JSON.parse(readFileSync(file, "utf8"));
const target = `messages/${locale}.json`;
const messages = JSON.parse(readFileSync(target, "utf8"));
const { EmailsExtra, ...rest } = add;
Object.assign(messages, rest);
if (EmailsExtra) messages.Emails = { ...messages.Emails, ...EmailsExtra };
writeFileSync(target, JSON.stringify(messages, null, 2) + "\n");
console.log(`merged into ${target}`);
