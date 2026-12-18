// Bundles the 3D figure (figure3d.js + three.js + body.glb + marks.png) into one browser module.
// build.mjs inlines the result into the Lambda as the "figure-bundle" import; vitest.config.ts does
// the same for tests. The route that serves it is /_figure.js (src/app/routes.ts).
import { readdirSync, readFileSync } from "node:fs";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

export async function bundleFigure() {
  const out = await build({
    entryPoints: [fileURLToPath(new URL("./figure3d.js", import.meta.url))],
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    minify: true,
    write: false,
    loader: { ".glb": "binary", ".png": "dataurl" },
  });
  return out.outputFiles[0].text;
}

/** The workout share card (../share.js, BP-028) as one small browser module, the "share-bundle" import (/_share.js). */
export async function bundleShare() {
  const out = await build({
    entryPoints: [fileURLToPath(new URL("../share.js", import.meta.url))],
    bundle: true, format: "esm", platform: "browser", target: "es2022", minify: true, write: false,
  });
  return out.outputFiles[0].text;
}

/** The list thumbnails (thumbs/*.webp, made by make_thumbs.mjs) as one module, { exercise id: data URL }, served
 *  at /_thumbs.js as the "thumbs-bundle" import. One text file: the Lambda sends no binary, and a list makes one request. */
export function bundleThumbs() {
  const dir = new URL("./thumbs/", import.meta.url);
  const urls = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort().map((f) =>
    [f.slice(0, -5), `data:image/webp;base64,${readFileSync(new URL(f, dir), "base64")}`]);
  return `export default ${JSON.stringify(Object.fromEntries(urls))};`;
}

/** The app icons (../icons/*.png, exported from Paper) as JSON, { file name: base64 }, the "icons-bundle" import.
 *  The routes send them as binary (Res.base64), so browsers and phones get real PNG files. */
export function bundleIcons() {
  const dir = new URL("../icons/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".png")).sort().map((f) => [f, readFileSync(new URL(f, dir), "base64")]);
  return JSON.stringify(Object.fromEntries(files));
}
