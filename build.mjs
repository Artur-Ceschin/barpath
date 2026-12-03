// Bundles the Lambda into dist/handler.mjs. .html/.css/.txt files are inlined as strings, and so is
// the 3D figure's browser bundle (the "figure-bundle" import, served at /_figure.js).
import { build } from "esbuild";
import { bundleFigure } from "./src/app/web/figure/bundle.mjs";

const figureJs = await bundleFigure();

await build({
  entryPoints: ["src/core/handler.ts"],
  outfile: "dist/handler.mjs",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  minify: true,
  sourcemap: false,
  // The Lambda Node.js 22 runtime ships AWS SDK v3.
  external: ["@aws-sdk/*"],
  loader: { ".html": "text", ".css": "text", ".txt": "text" },
  plugins: [{
    name: "figure-bundle",
    setup(b) {
      b.onResolve({ filter: /^figure-bundle$/ }, (a) => ({ path: a.path, namespace: "figure" }));
      b.onLoad({ filter: /.*/, namespace: "figure" }, () => ({ contents: figureJs, loader: "text" }));
    },
  }],
  banner: {
    js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
  },
});
console.log("built dist/handler.mjs");
