// Builds the static showcase into vitrin/dist. Run from the repository root: node vitrin/build.mjs
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import tailwind from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

const out = "vitrin/dist";
// Pages serves from a subfolder, so pictures are addressed relative to the page.
const relative = (text) => text.replaceAll("/art/", "art/");

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

await build({
  entryPoints: ["vitrin/main.tsx"], outdir: out, bundle: true, splitting: true, format: "esm", minify: true,
  jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' },
});

const source = "src/app/globals.css";
const site = await postcss([tailwind()]).process(await readFile(source, "utf8"), { from: source });
const fonts = `
@font-face { font-family: "Infellas Sans"; src: url("fonts/infellas-sans.woff2") format("woff2"); font-weight: 400 700; font-stretch: 100% 125%; font-display: swap; }
:root { --font-main: "Infellas Sans"; --font-rare: "Infellas Sans"; }
`;
const film = await readFile(`${out}/main.css`, "utf8");
await writeFile(`${out}/main.css`, relative(site.css + fonts + film));
await writeFile(`${out}/main.js`, relative(await readFile(`${out}/main.js`, "utf8")));

await cp("public/art", `${out}/art`, { recursive: true });
await cp("src/app/icon.svg", `${out}/icon.svg`);
await mkdir(`${out}/fonts`, { recursive: true });
await cp("src/fonts/infellas-sans.woff2", `${out}/fonts/infellas-sans.woff2`);
await writeFile(`${out}/index.html`, `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Infellas: What if it works?</title>
<link rel="icon" type="image/svg+xml" href="icon.svg">
<link rel="stylesheet" href="main.css">
</head>
<body style="margin:0;background:#1628a4">
<div id="root"></div>
<script type="module" src="main.js"></script>
</body>
</html>
`);
