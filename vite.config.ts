import { defineConfig } from "vite";
import { readdirSync } from "node:fs";

const BUILD = Date.now().toString(36);
// version.json obok index.html: aplikacja porównuje go ze swoim znacznikiem i prosi o odświeżenie, gdy na serwerze jest nowsza wersja
const versionFile = () => ({ name: "version-json", generateBundle(this: { emitFile: (f: { type: "asset"; fileName: string; source: string }) => void }) { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ build: BUILD }) }); } });

// precache.json: lista plików, bez których gra nie ruszy pod ziemią. Aplikacja pobiera je w tle po pierwszym wejściu (src/main.ts, warmCache),
// bo service worker sam z siebie zapamiętuje tylko to, co przeszło przez niego, a pierwsza wizyta przechodzi obok.
const precacheFile = () => ({ name: "precache-json", generateBundle(this: { emitFile: (f: { type: "asset"; fileName: string; source: string }) => void }, _o: unknown, bundle: Record<string, unknown>) {
  const built = Object.keys(bundle).filter((f) => /\.(js|css|woff2)$/.test(f));
  const audio = readdirSync("public/audio").filter((f) => f.endsWith(".mp3")).map((f) => "audio/" + f);
  this.emitFile({ type: "asset", fileName: "precache.json", source: JSON.stringify({ build: BUILD, files: ["./", "manifest.webmanifest", "icon.svg", "live/klucze.json", "live/rejestr.json", ...built], audio }) });
} });

// GitHub Pages serwuje projekt pod /akta-lessu-platforma/ (dev i preview też, żeby ścieżki były identyczne).
export default defineConfig({
  base: "/akta-lessu-platforma/",
  define: { __BUILD__: JSON.stringify(BUILD) }, // znacznik budowy do linków poza aplikacją (omija pamięć podręczną HTML)
  plugins: [versionFile(), precacheFile()],
  build: { target: ["es2020", "safari14", "chrome90"], sourcemap: false },
  test: { environment: "node" },
});
