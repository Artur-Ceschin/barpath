---
status: draft          # draft | needs-design | ready | done
priority: 3            # 1 = next, 2 = soon, 3 = later
depends_on: []         # e.g. [BP-001]
design: []             # approved frames in designs/, required for UI work
---

# BP-013: Review follow-up gate only trusts the review bot

## Why
The follow-up job in `.github/workflows/review.yml` takes the last issue comment that starts with `Verdict:`, from any author, and reads every inline comment. Anyone who can comment can start a 40-turn agent run that has `contents: write`, and a stale summary from an earlier run is used when the new review fails before posting.

## Scope
- In the `findings` step of `.github/workflows/review.yml`, filter both `gh api --jq` expressions on the review author's login (`.user.login == "github-actions[bot]"`, or the login the review action actually posts as).
- Optionally ignore comments older than the start of the current workflow run (`created_at`).

## Acceptance criteria
- [ ] A `Verdict:` comment from another user does not start the follow-up job.
- [ ] Inline comments from other users are not written to `inline.json`.
- [ ] A stale bot summary from before the current run does not start the job (if the `created_at` check is included).

## Validation
- Standard. Check the bot login on a real review comment with `gh api`.

## Out of scope
- Changing what the follow-up agent does.

## Notes
Found by the review on PR #19. Touches `.github/`, so the owner makes the change.

## Build log
_Filled in by the agent in the PR._
