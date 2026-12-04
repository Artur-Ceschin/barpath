---
status: done
priority: 1
depends_on: []
design: []
---

# BP-007: Cheaper agents: shorter CLAUDE.md, open-PR cap, review limits

## Why
Several agents will work on the repo on the owner's Claude subscription. Most of the cost is waste:
agents re-reading a long CLAUDE.md every turn, PRs piling up and going stale, and unbounded reviews.

## Scope
- Trim CLAUDE.md to the rules that apply to BarPath (drop the mvp-factory setup text).
- `backlog/README.md`: agents stop when 3 or more `claude/*` PRs are open.
- Review workflow: Sonnet 5.5, `--max-turns 15`, 10-minute timeout, skip PRs that only touch
  `backlog/`, `designs/` or Markdown.

## Acceptance criteria
- [x] CLAUDE.md keeps every rule that still applies and is under 5 KB (was 12 KB).
- [x] The pick rule in `backlog/README.md` starts with the open-PR cap.
- [x] `review.yml` sets the model, turn cap, timeout and `paths-ignore`.

## Validation
- Standard. This PR changes `.github/workflows/`, so the review agent runs on it: the first run with the token.

## Out of scope
- The staggered scheduled tasks (set up outside the repo, in claude.ai).

## Notes
- Dropped from CLAUDE.md: template setup steps already done (routes export, manifest, landing sections),
  Pluggy (not in SPEC), "placeholder notes app" (wrong now). Kept, shortened: git, secrets, money, Paper
  first, simplicity, docs next to code, data under `USER#`, free-tier 402, input, AI caching, CSP, tests,
  design rules.

## Build log
- CLAUDE.md 12.1 KB → 4.3 KB, with a short code map so agents open the right files first.
- Added the open-PR cap and the review limits; README.md describes them.
