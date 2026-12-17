import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import { bundleFigure, bundleIcons, bundleShare, bundleThumbs } from "./src/app/web/figure/bundle.mjs";

// Mirrors esbuild's text loader so tests can import .html/.css/.txt like the Lambda bundle does.
// Imports resolve to "<file>.text.js" so Vite/Vitest CSS handling never sees a .css id, then load as strings.
const rawText = (): Plugin => ({
  name: "raw-text",
  enforce: "pre",
  resolveId(source, importer) {
    if (/\.(html|css|txt)$/.test(source) && importer) return `${resolve(dirname(importer), source)}.text.js`;
  },
  load(id) {
    const m = /^(.+\.(?:html|css|txt))\.text\.js$/.exec(id);
    if (m) return `export default ${JSON.stringify(readFileSync(m[1]!, "utf8"))};`;
  },
});

// The 3D figure's browser bundle, its thumbnails, the app icons and the share card, built the same way build.mjs inlines it into the Lambda.
const figureBundle = (): Plugin => ({
  name: "figure-bundle",
  resolveId: (source) => (/^(figure|thumbs|icons|share)-bundle$/.test(source) ? `\0${source}` : undefined),
  load: async (id) => {
    const js = id === "\0figure-bundle" ? await bundleFigure() : id === "\0thumbs-bundle" ? bundleThumbs() : id === "\0icons-bundle" ? bundleIcons() : id === "\0share-bundle" ? await bundleShare() : undefined;
    return js && `export default ${JSON.stringify(js)};`;
  },
});

export default defineConfig({
  plugins: [rawText(), figureBundle()],
  test: {
    environment: "node",
    env: {
      DB_DRIVER: "memory",
      AI_DRIVER: "stub",
      JWT_SECRET: "test-secret",
      ADMIN_TOKEN: "test-admin",
      APP_NAME: "Test App",
      PRICE_CENTS: "1990",
      PRICE_CURRENCY: "usd",
      APP_LOCALE: "en-US",
    },
  },
});
