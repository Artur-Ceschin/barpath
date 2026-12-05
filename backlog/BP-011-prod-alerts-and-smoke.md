---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-011: Prod alerts and post-deploy smoke checks

## Why
Nothing tells the owner when prod breaks, and the smoke checks in `manifest.ts` never run.

## Scope
- CloudWatch alarms (in `serverless.yml`, core file: owner OK needed): Lambda errors ≥ 1 in 5 minutes,
  API 5xx ≥ 5 in 5 minutes, Lambda p95 duration > 5 s. One SNS topic that emails the owner.
- `pnpm smoke <url>` runs `manifest.smoke` against a deployed URL; `pnpm run deploy` runs it after deploying.
- `/api/health` reports the `package.json` version since BP-014; add the git SHA only if a release tag is not enough.

## Acceptance criteria
- [ ] A forced error in a test stage emails the owner within 10 minutes.
- [ ] `pnpm smoke` exits non-zero when a check fails, and prints which one.
- [ ] `/api/health` shows the deployed commit.

## Validation
- Standard, plus one alarm fired on a test stage.

## Out of scope
- Paid monitoring tools, dashboards.

## Notes
- Cost: about $0.30/month for 3 alarms; SNS email is free at this volume.
- Owner decision: the alert email address (set as an SSM parameter, never in the repo).

## Build log
_Filled in by the agent in the PR._
