// Renders thumbs/<id>.webp, the list thumbnail of every exercise, from the 3D figure. Needs Google Chrome.
// Run it after adding or changing a motion:  node --import tsx src/app/web/figure/make_thumbs.mjs
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { bundleFigure } from "./bundle.mjs";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const OUT = fileURLToPath(new URL("./thumbs/", import.meta.url));
const SIZE = 216; // 72px on a 3x phone

// The key position (index into the motion's `stills`) that reads best small. Default: 2, the far end of the rep.
const STEP = {
  pushup: 0, "incline-pushup": 0, "diamond-pushup": 0, "ring-pushup": 0, "pike-pushup": 0,
  "triceps-extension": 0, "bench-triceps-extension": 0, "ring-triceps-extension": 0,
  "australian-row": 3, "ring-row": 3, "bodyweight-curl": 3, "ring-curl": 3,
  pullup: 1, "weighted-pullup": 1, "pistol-squat": 1, "dead-bug": 1, "hollow-body-hold": 0, "wall-handstand": 3,
};

const page = `<!doctype html><script type="module">
  const post = (body) => fetch("/done", { method: "POST", body: JSON.stringify(body) });
  try {
    const f = await import("/figure.js"), step = ${JSON.stringify(STEP)}, out = {};
    for (const id of await (await fetch("/ids")).json()) out[id] = f.thumb(id, step[id] ?? 2, ${SIZE});
    await post(out);
  } catch (e) { await post({ error: String(e) }); }
</script>`;

const { LIBRARY } = await import("../../library.ts");
const js = await bundleFigure();
const profile = mkdtempSync(join(tmpdir(), "thumbs-"));
let chrome;
const thumbs = await new Promise((ok, fail) => {
  const server = createServer(async (req, res) => {
    if (req.url !== "/done") {
      const [type, body] = { "/figure.js": ["text/javascript", js], "/ids": ["application/json", JSON.stringify(LIBRARY.map((e) => e.id))] }[req.url] ?? ["text/html", page];
      res.writeHead(200, { "content-type": type }).end(body);
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    res.end();
    server.close();
    ok(JSON.parse(Buffer.concat(chunks).toString()));
  }).listen(0, "127.0.0.1", () => {
    chrome = spawn(CHROME, ["--headless=new", "--no-first-run", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
    chrome.on("error", fail);
  });
});
const closed = new Promise((r) => chrome.on("exit", r));
chrome.kill();
await closed;
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
if (thumbs.error) throw new Error(thumbs.error);

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const [id, url] of Object.entries(thumbs)) writeFileSync(join(OUT, `${id}.webp`), Buffer.from(url.split(",")[1], "base64"));
console.log(`${Object.keys(thumbs).length} thumbnails in ${OUT}`);
process.exit(0);
