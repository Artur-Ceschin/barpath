---
status: done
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
- The smoke run first checks that `/api/health` reports the `package.json` version (BP-014), so a
  deploy from the wrong checkout fails loudly.

## Acceptance criteria
- [ ] A forced error in a test stage emails the owner within 10 minutes. (Owner check after deploy.)
- [x] `pnpm smoke` exits non-zero when a check fails, and prints which one.
- [x] The smoke run fails when prod reports a different version than `package.json`.

## Validation
- Standard, plus one alarm fired on a test stage.

## Out of scope
- Paid monitoring tools, dashboards.

## Notes
- Cost: about $0.30/month for 3 alarms; SNS email is free at this volume.
- Owner decision: the alert email address (set as an SSM parameter, never in the repo).

## Build log
- `serverless.yml` (owner OK on 2026-12-05): SNS topic `<service>-<stage>-alerts` and three alarms
  (Lambda errors ≥ 1/5 min, API 5xx ≥ 5/5 min, Lambda p95 > 5 s), output `AlertsTopicArn`. The email
  subscription is made once by the owner with `aws sns subscribe` (README → Alerts), so no address is
  in the repo. Checked with `osls package`: the alarms reference `ApiLambdaFunction`, `HttpApi` and
  stage `$default`.
- `smoke.ts` + `pnpm smoke <url|stage>`: version check, then `manifest.smoke` with a throwaway
  `*@smoke.invalid` user that is deleted at the end. `pnpm run deploy <stage>` runs it after deploying.
- Evidence: `tests/app.smoke.test.ts` (healthy deploy passes and frees its user; wrong version fails;
  failing check is named; unreachable app is reported, not thrown). `pnpm smoke http://localhost:3000`
  against `pnpm dev` printed "Smoke OK" (exit 0); no argument prints usage (exit 2).
- Replaced "health shows the deployed commit" with the version check, as agreed when picking the ticket.
- Not verified here: the alarm email (needs a deploy). Follow-up: the `barpath-deploy` IAM policy may
  need `sns:*` and `cloudwatch:PutMetricAlarm`/`DeleteAlarms` on `mvp-calisthenics-coach-*`.
