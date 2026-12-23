// Zmiana nazwy własnej fikcyjnej fundacji w całej treści jednym poleceniem.
// Nazwa własna to to, co stoi po słowie „Fundacja” (ono się odmienia: Fundacji, Fundację), np. „Sandomierska Memoria”.
//
// Podgląd (niczego nie zapisuje):   node scripts/nazwa-fundacji.mjs "Memoria Lessu"
// Zapis:                            node scripts/nazwa-fundacji.mjs "Memoria Lessu" --zapisz
// Spółka-córka („Memoria Nieruchomości”) zmienia się tylko wtedy, gdy podasz --spolka "Nowa Nazwa Spółki".
// Po zapisie: node scripts/seal-cases.mjs codes.local.json && npm test && npm run build
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const write = args.includes("--zapisz");
const spolkaIdx = args.indexOf("--spolka");
const spolka = spolkaIdx >= 0 ? args[spolkaIdx + 1] : null;
const next = args.find((a, i) => !a.startsWith("--") && (spolkaIdx < 0 || i !== spolkaIdx + 1));
if (!next || next.length < 3) { console.error('Podaj nową nazwę własną, np. "Memoria Lessu".'); process.exit(1); }
if (/^Fundacj/i.test(next)) { console.error('Bez słowa „Fundacja”: samo to, co stoi po nim.'); process.exit(1); }

const cfgPath = "src/content/config.json";
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
const prev = cfg.fundacjaNazwa;
if (!prev) { console.error("Brak fundacjaNazwa w config.json."); process.exit(1); }
if (prev === next && !spolka) { console.log("Nazwa już taka jest. Nic do zrobienia."); process.exit(0); }

const walk = (dir, exts) => !existsSync(dir) ? [] : readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p, exts) : exts.some((e) => p.endsWith(e)) ? [p] : []; });
const files = [
  ...walk("src/content", [".json"]),
  ...walk("public/fundacja", [".html"]),
  ...walk("public/live", [".json"]).filter((p) => !p.includes("klucze")),
  ...walk("content-prywatne/cases", [".json"]),
  ...walk("tests", [".ts"]),
];
const OLD_SPOLKA = "Memoria Nieruchomości";
let total = 0;
for (const p of files) {
  const before = readFileSync(p, "utf8");
  let after = before.split(prev).join(next);
  if (spolka) after = after.split(OLD_SPOLKA).join(spolka);
  const n = before.split(prev).length - 1 + (spolka ? before.split(OLD_SPOLKA).length - 1 : 0);
  if (!n) continue;
  total += n; console.log(`${String(n).padStart(3)}  ${p}`);
  if (write) writeFileSync(p, after);
}
console.log(`${write ? "Zmieniono" : "Do zmiany"}: ${total} wystąpień w treści („${prev}” → „${next}”${spolka ? `, spółka → „${spolka}”` : ""}).`);
if (!existsSync("content-prywatne/cases")) console.log("UWAGA: brak content-prywatne/cases. Sprawy 5–7 trzeba poprawić i zapieczętować osobno.");
if (!write) console.log("To był podgląd. Dodaj --zapisz, żeby zapisać.");
else console.log("Teraz: node scripts/seal-cases.mjs codes.local.json && npm test && npm run build");
