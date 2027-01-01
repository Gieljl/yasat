/**
 * Builds the app to publish as a Claude artifact:
 *   yarn build:artifact "PR 43"   →  build-artifact/index.html and phone.html
 * Both are the same page: index.html shows phone.html in two iPhones on a computer.
 * The label tells which change is in it (menu → About).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { build } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (file) => path.join(root, "src", file);
const label = process.argv[2] ?? "";
const ENTRY = src("artifact/index.tsx");

// What an artifact cannot do, and what takes its place.
const replacements = {
  [src("app/testMode.ts")]: src("artifact/testMode.ts"),
  [src("serviceworkerWrapper.tsx")]: src("artifact/noServiceWorker.ts"),
};
const replaced = new Set();

const result = await build({
  configFile: false,
  root,
  publicDir: false,
  logLevel: "warn",
  plugins: [
    {
      name: "yasa7-artifact",
      enforce: "pre",
      async resolveId(source, importer, options) {
        const found = await this.resolve(source, importer, { ...options, skipSelf: true });
        if (!found || !(found.id in replacements)) return null;
        replaced.add(found.id);
        return replacements[found.id];
      },
    },
    react(),
  ],
  define: {
    "process.env.PUBLIC_URL": '""',
    "process.env.REACT_APP_BUILD_DATE": '""',
    "process.env.REACT_APP_STATS_SERVER": '""',
    "process.env.REACT_APP_BUILD_VERSION": JSON.stringify(label),
  },
  build: {
    write: false,
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 10_000,
    rollupOptions: { input: ENTRY, output: { codeSplitting: false } },
  },
});

const files = [result].flat().flatMap((r) => r.output);
const scripts = files.filter((f) => f.type === "chunk");
const styles = files.filter((f) => f.fileName.endsWith(".css"));
if (scripts.length !== 1 || files.length !== scripts.length + styles.length) {
  throw new Error(`Not everything fits in one page: ${files.map((f) => f.fileName).join(", ")}`);
}
if (replaced.size !== Object.keys(replacements).length) {
  throw new Error("A file that src/artifact/ takes the place of is no longer used.");
}

const script = scripts[0].code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");
const page = `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<title>Yasat proefversie</title>
<meta name="claude:search" content="Speelbare proefversie van Yasat, een app voor het kaartspel Yasat. Open met één tik een spel dat al bezig is, zoals na zes rondes of in de laatste ronde, in de scoretracker of tegen de computer. Werkt op de telefoon; op een computer staat de app in een iPhone 13 mini en een iPhone 17 naast elkaar. Licht en donker, in het Nederlands en Engels. Bevat ook Regicide en Flip 7.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Besley:wght@400;700;900&family=Space+Grotesk:wght@700;800&display=swap" rel="stylesheet">
<style>${styles.map((f) => f.source).join("\n")}</style>
</head>
<body>
<div id="root"></div>
<script type="module">${script}</script>
</body>
</html>
`;
const out = path.join(root, "build-artifact");
mkdirSync(out, { recursive: true });
for (const name of ["index.html", "phone.html"]) {
  writeFileSync(path.join(out, name), page);
  console.log(path.join(out, name));
}
