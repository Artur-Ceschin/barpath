// Bundles the Lambda into dist/handler.mjs. .html/.css/.txt files are inlined as strings, and so is
// the 3D figure's browser bundle ("figure-bundle", served at /_figure.js) and its thumbnails ("thumbs-bundle", /_thumbs.js), the app icons ("icons-bundle") and the share card ("share-bundle", /_share.js).
import { build } from "esbuild";
import { bundleFigure, bundleIcons, bundleShare, bundleThumbs } from "./src/app/web/figure/bundle.mjs";

const bundles = { "figure-bundle": await bundleFigure(), "thumbs-bundle": bundleThumbs(), "icons-bundle": bundleIcons(), "share-bundle": await bundleShare() };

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
      b.onResolve({ filter: /^(figure|thumbs|icons|share)-bundle$/ }, (a) => ({ path: a.path, namespace: "figure" }));
      b.onLoad({ filter: /.*/, namespace: "figure" }, (a) => ({ contents: bundles[a.path], loader: "text" }));
    },
  }],
  banner: {
    js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);",
  },
});
console.log("built dist/handler.mjs");
