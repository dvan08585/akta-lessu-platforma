// Losuje kody gościa (jednorazowe, do „sprawy dla przyjezdnych”) i dopisuje ich skróty do puli na serwerze.
// Kody jawne zostają tylko u autora: content-prywatne/kody-goscia-<data>.txt (poza gitem). Serwer zna same skróty.
//
// Podgląd (nic nie wysyła, nic nie zapisuje):   node scripts/kody-goscia.mjs 50
// Zapis pliku i wysyłka do puli:                 ADMIN_TOKEN=… node scripts/kody-goscia.mjs 50 --wyslij
// Stan puli:                                     ADMIN_TOKEN=… node scripts/kody-goscia.mjs --stan
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash, randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPRSTUWXYZ23456789"; // jak w src/engine/gosc.ts
const hash = (code) => createHash("sha256").update("akta-lessu:gosc:" + code.replace(/[^A-Z0-9]/g, "")).digest("hex");
// Samokontrola: ten sam wektor sprawdza test klienta (tests/engine.test.ts). Jeśli się rozjadą, kody nie zadziałają.
if (hash("ABCD-2345") !== "df6e5f01dc569f132bd1706d62402f0c0c4a11ee42f93de50391453c101108ae") { console.error("Skrót kodu liczy się inaczej niż w grze. Przerywam."); process.exit(1); }

const args = process.argv.slice(2);
const url = JSON.parse(readFileSync("src/content/config.json", "utf8")).backendUrl?.replace(/\/$/, "");
const token = process.env.ADMIN_TOKEN;
const auth = { authorization: `Bearer ${token}`, "content-type": "application/json" };

if (args.includes("--stan")) {
  if (!token || !url) { console.error("Potrzebny ADMIN_TOKEN i backendUrl w config.json."); process.exit(1); }
  const r = await fetch(url + "/goscie", { headers: auth }); console.log(r.status, await r.text()); process.exit(r.ok ? 0 : 1);
}

const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 0);
if (!(n >= 1 && n <= 2000)) { console.error("Podaj liczbę kodów (1–2000), np. 50."); process.exit(1); }
const codes = new Set();
while (codes.size < n) {
  const c = Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  if (/\d/.test(c)) codes.add(c.slice(0, 4) + "-" + c.slice(4)); // zawsze co najmniej jedna cyfra: nie pomyli się z kodem z książki
}
const list = [...codes];
if (!args.includes("--wyslij")) { console.log(`Podgląd: ${n} kodów, np. ${list.slice(0, 3).join(", ")}. Nic nie zapisano i nic nie wysłano. Dodaj --wyslij.`); process.exit(0); }
if (!token || !url) { console.error("Potrzebny ADMIN_TOKEN i backendUrl w config.json."); process.exit(1); }
const r = await fetch(url + "/goscie", { method: "PUT", headers: auth, body: JSON.stringify({ add: list.map(hash) }) });
const body = await r.text();
if (!r.ok) { console.error("Serwer odmówił:", r.status, body, "\nKodów nie zapisano."); process.exit(1); }
mkdirSync("content-prywatne", { recursive: true });
const file = `content-prywatne/kody-goscia-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.txt`;
writeFileSync(file, list.join("\n") + "\n");
console.log(`Pula: ${body}\nKody jawne: ${file} (poza gitem; zrób kopię).`);
