---
status: done
priority: 1
depends_on: []
design: []
---

# BP-013: Review follow-up gate only trusts the review bot

## Why
The follow-up job in `.github/workflows/review.yml` takes the last issue comment that starts with `Verdict:`, from any author, and reads every inline comment. Anyone who can comment can start a 40-turn agent run that has `contents: write`, and a stale summary from an earlier run is used when the new review fails before posting.

## Scope
- In the `findings` step of `.github/workflows/review.yml`, filter both `gh api --jq` expressions on the review author's login (`.user.login == "github-actions[bot]"`, or the login the review action actually posts as).
- Optionally ignore comments older than the start of the current workflow run (`created_at`).

## Acceptance criteria
- [x] A `Verdict:` comment from another user does not start the follow-up job.
- [x] Inline comments from other users are not written to `inline.json`.
- [x] A stale bot summary from before the current run does not start the job (if the `created_at` check is included).

## Validation
- Standard. Check the bot login on a real review comment with `gh api`.

## Out of scope
- Changing what the follow-up agent does.

## Notes
Found by the review on PR #19. Touches `.github/`, so it was built in a local session, not by the follow-up agent. Priority 1: the repo is public, so any GitHub user can comment on a PR.

## Build log
- **Changed:** the `findings` step keeps only comments by `github-actions[bot]` created since this run
  started (`run_started_at` of `github.run_id`), for both the summary and `inline.json`; `per_page=100`.
- **Validated** against PR #19's real comments with `gh api`: with a past start time the bot's
  "Verdict: Needs changes — 1 findings" and its one inline comment pass; with a future start time
  (= a stale or earlier summary) both come back empty, so the job skips. The bot login was checked on
  PR #19 (`github-actions[bot]`, type Bot). A stranger's comment fails the login check the same way.
