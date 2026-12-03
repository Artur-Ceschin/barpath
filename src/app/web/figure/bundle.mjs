// Bundles the 3D figure (figure3d.js + three.js + body.glb + marks.png) into one browser module.
// build.mjs inlines the result into the Lambda as the "figure-bundle" import; vitest.config.ts does
// the same for tests. The route that serves it is /_figure.js (src/app/routes.ts).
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
