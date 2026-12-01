# Sign-up baseline flow (mobile 390px), approved 2026-12-01

Frames: `signup-strength-mobile.png` (1/4), `signup-schedule-mobile.png` (2/4),
`signup-equipment-mobile.png` (3/4), `signup-goal-mobile.png` (4/4), `signup-start-mobile.png` (summary).
Exact values from Paper; map them to the theme tokens in `src/app/web/theme.css`.

## Shared layout (every step)
- Screen: padding 62px top, 20px sides, 34px bottom; column with 28px gap (summary: 24px).
- Top row: left link 15/20 Inter muted (`Skip for now` on step 1, `← Back` after); right
  `STEP N OF 4` 12/16 Inter 600, letter-spacing 0.14em, uppercase, muted.
- Progress: 4 bars, 4px high, 6px gap, radius 2px; done = primary (#C6F432), todo = text at 12%.
- Title: Big Shoulders 800, 48/46, uppercase, text color. Lead: Inter 16/24 muted, 10px below.
- Primary button pinned to the bottom (spacer grows above it): 56px high, radius 12px, primary
  fill, label Inter 17/20 700 in #121417. One primary per screen.
- Cards: surface #1C1F24, border 1.5px text at 8%, radius 14px. Selected: border primary.
- Colors: bg #121417, text #F2F0EA, muted #A3A9B1, primary #C6F432, accent #FF7A1A (numbers, Pro tag).

## 1 · Strength — "How strong are you today?"
- Lead: "Your best single set, good form. A guess is fine. You can retest later."
- Two cards (padding 18px, gap 14px): title 16/20 600 + right hint 13/18 muted
  (`Strict pull-ups` / "dead hang, chin over"; `Push-ups` / "chest to fist height").
- Stepper: 56px high, radius 12px, border text at 18%; − and + are 48×48 tap targets (24px glyph);
  value Big Shoulders 700 36/36 in accent. − is muted at 50% when the value is 0.
- "I can't do one yet" checkbox (22px, radius 7px; checked = primary fill + dark check) sets 0.
  When checked on pull-ups, show note 13/18 muted: "That's where most people start. You'll begin
  with rows and slow negatives."
- Limits from `PUT /api/baseline`: pull-ups 0–100, push-ups 0–200. Button: `Continue`.

## 2 · Schedule — "When do you train?"
- Lead: "Pick what you'll actually keep. Three short sessions beat five skipped ones."
- `DAYS A WEEK` label (12/16 600, 0.12em, uppercase, muted) with the weekdays on the right
  (13/18 muted, from `SCHEDULE`, e.g. "Mon · Wed · Fri").
- Four tiles 2 / 3 / 4 / 5: 64px high, gap 8px, radius 12px, card style; number Big Shoulders 700
  30px. Selected: primary border and primary number. 3 is the default and shows "Best start" 11/14 600 muted.
- Week strip: 7 columns, gap 6px; bar 6px high radius 3px (training day = text color, rest = text
  at 8%); letter 12/16 below (training day = text 600, rest = muted).
- `MINUTES PER SESSION`: pills 20 / 30 / 45 / 60, 48px high, radius 999px, border text at 18%;
  selected = 1.5px text border + text at 8% fill. Default 30. Note: "Includes warm-up and rest between sets."
- Button: `Continue`.

## 3 · Equipment
- Approved earlier: `signup-equipment-mobile.png` (same as the Account equipment switches).

## 4 · Goal — "What are you after?"
- Lead: "Tell us what you're chasing. Every plan trains your whole body."
- Three radio cards (padding 16px, gap 10px), title 16/20 600 + description 13/18 muted; radio 24px
  (selected = 7px primary ring, else 1.5px border text at 20%):
  - `strength` "Get strong": "Your first pull-up, then more of the hard moves." (default)
  - `muscle` "Build muscle": "Look and feel stronger in the mirror, not just on the bar."
  - `skill` "Learn a skill" + `Pro` tag (11/14 700 accent on accent at 12%, radius 999px):
    "Work toward muscle-up, handstand or front lever. Skill practice is Pro." Free users can pick it.
- Button: `See my starting point` (submits `PUT /api/baseline`).

## Summary — "Here's where you begin."
- Top link `← Edit answers` (back to step 1 with answers kept). Kicker `YOUR STARTING POINT` in primary.
- Lead: "{days} full-body sessions a week, about {minutes} minutes. Two easy sessions in a row and you move up."
- One row per chain from the response `levels`: label 62px wide (12/16 600, 0.08em, uppercase,
  muted), exercise 15/20 600 text, target 64px wide right-aligned 14/18 muted ("8 reps", "20s");
  rows 11px vertical padding, 1px divider text at 8%.
- Button: `Start my plan` → Today.
