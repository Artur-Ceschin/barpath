// BP-028: the "Share" card on the session's Done screen. A 1080×1350 PNG drawn in the browser (nothing goes to
// the server) and handed to the phone's share sheet, or downloaded where there is none. Served at /_share.js;
// the page imports it when the Done screen opens. Design: designs/share-card.png.

const W = 1080, H = 1350, PAD = 88;
const BG = "#121417", TEXT = "#F2F0EA", MUTED = "#A3A9B1", LINE = "#2A2E34", ORANGE = "#FF7A1A", LIME = "#C6F432";
const DISPLAY = '"Big Shoulders Display", "Big Shoulders", "Arial Narrow", sans-serif';
const BODY = '"Inter", system-ui, sans-serif';
const MAX_ROWS = 5; // what fits between the headline and the stats

const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** What the card shows, from the session just finished. Pure, so it's unit tested.
 *  items/done: the run's exercises and the reps (or seconds) logged per set. streak/trainedThisWeek: today's
 *  stats from before this workout, so the streak grows by one when this is the week's first workout. */
export function cardData({ title, items, done, durationSec, streak, trainedThisWeek, date }) {
  const rows = items.flatMap((it, i) => {
    const sets = done[i] ?? [];
    if (!sets.length) return [];
    const u = it.unit === "s" ? "s" : "";
    const same = sets.every((v) => v === sets[0]);
    return [{ name: it.name, amount: same ? `${sets.length} × ${sets[0]}${u}` : sets.map((v) => `${v}${u}`).join(" · ") }];
  });
  const shown = rows.length > MAX_ROWS ? rows.slice(0, MAX_ROWS - 1) : rows;
  return {
    kicker: `${title} · ${date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`,
    rows: shown,
    more: rows.length - shown.length,
    time: clock(Math.max(0, Math.floor(durationSec))),
    streak: trainedThisWeek ? streak : streak + 1,
  };
}

function text(ctx, s, x, y, { font, color, spacing = 0, align = "left" }) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.letterSpacing = `${spacing}px`; // ignored by browsers without canvas letter-spacing; the card still reads
  ctx.fillText(s, x, y);
}

/** Draws the card. Positions follow the Paper frame (top-aligned text baselines). */
function draw(ctx, d) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  text(ctx, d.kicker.toUpperCase(), PAD, PAD + 28, { font: `600 30px ${BODY}`, color: MUTED, spacing: 4 });
  text(ctx, "WORK", PAD - 4, PAD + 76 + 200, { font: `800 250px ${DISPLAY}`, color: TEXT, spacing: -2.5 });
  text(ctx, "DONE.", PAD - 4, PAD + 76 + 410, { font: `800 250px ${DISPLAY}`, color: TEXT, spacing: -2.5 });

  const rows = [...d.rows.map((r) => [r.name, r.amount]), ...(d.more ? [[`+${d.more} more`, ""]] : [])];
  const rowH = rows.length > 4 ? 84 : 98; // 98 as in the frame; five rows get tighter so they clear the headline
  const listTop = 584 + Math.max(0, (1110 - 584 - rows.length * rowH) / 2);
  ctx.fillStyle = LINE;
  ctx.fillRect(PAD, listTop, W - 2 * PAD, 2);
  rows.forEach(([name, amount], i) => {
    const y = listTop + 2 + i * rowH;
    text(ctx, name, PAD, y + rowH / 2 + 14, { font: `600 40px ${BODY}`, color: d.more && i === rows.length - 1 ? MUTED : TEXT });
    text(ctx, amount, W - PAD, y + rowH / 2 + 17, { font: `700 48px ${DISPLAY}`, color: TEXT, align: "right" });
    ctx.fillStyle = LINE;
    ctx.fillRect(PAD, y + rowH - 2, W - 2 * PAD, 2);
  });

  const statsTop = H - PAD - 152;
  text(ctx, String(d.streak), PAD, statsTop + 100, { font: `800 120px ${DISPLAY}`, color: ORANGE });
  text(ctx, "week streak", PAD, statsTop + 146, { font: `500 30px ${BODY}`, color: MUTED });
  ctx.font = `800 120px ${DISPLAY}`;
  const streakW = ctx.measureText(String(d.streak)).width;
  ctx.font = `500 30px ${BODY}`;
  const timeX = PAD + Math.max(streakW, ctx.measureText("week streak").width) + 72;
  text(ctx, d.time, timeX, statsTop + 100, { font: `800 120px ${DISPLAY}`, color: TEXT });
  text(ctx, "time", timeX, statsTop + 146, { font: `500 30px ${BODY}`, color: MUTED });

  const box = 84, bx = W - PAD - box, by = H - PAD - box;
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.roundRect(bx, by, box, box, 20);
  ctx.fill();
  text(ctx, "B", bx + box / 2, by + 68, { font: `800 70px ${DISPLAY}`, color: BG, align: "center" });
  text(ctx, "BARPATH", bx - 20, by + 58, { font: `800 44px ${DISPLAY}`, color: TEXT, spacing: 1.8, align: "right" });
}

/** The card as a PNG file. Waits for the web fonts so the headline isn't drawn in a fallback font. */
export async function cardFile(d) {
  await Promise.all([`800 250px ${DISPLAY}`, `700 48px ${DISPLAY}`, `600 40px ${BODY}`, `500 30px ${BODY}`]
    .map((f) => document.fonts.load(f).catch(() => null)));
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  draw(canvas.getContext("2d"), d);
  const blob = await new Promise((ok) => canvas.toBlob(ok, "image/png"));
  return new File([blob], "barpath-workout.png", { type: "image/png" });
}

/** Opens the share sheet with the card, or downloads it where sharing files isn't supported (most desktops).
 *  A failed share also downloads it. Returns false when the user closed the sheet. */
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if (e.name === "AbortError") return false;
      // Anything else (no permission, the tap "expired", a share target that failed): download instead.
    }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}
