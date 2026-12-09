---
status: done
priority: 1
depends_on: [BP-031]
design: []
---

# BP-032: Rate limits against cost abuse

## Why
Nothing capped request volume: a flood scaled Lambda, DynamoDB and Bedrock (and the bill) without limit.
Sign-up and `POST /api/events` are public writes, and Pro plan rebuilds can each call Bedrock.
Owner asked for this on 2026-12-09.

## Scope
- API Gateway default route throttling: 50 req/s, burst 100 (`serverless.yml`).
- `src/core/ratelimit.ts`: fixed-window counters in the table with TTL. Anonymous ones key on a hash of the IP.
- Sign-up: 10 per IP per hour. `POST /api/events`: 600 per IP per hour. Pro `POST /api/plan`: 10 per day.
- `Req.ip` from API Gateway's `sourceIp`.

## Acceptance criteria
- [x] The 11th sign-up from one IP in an hour gets 429; another IP still signs up.
- [x] The 601st event from one IP in an hour gets 429.
- [x] The table stores a hash of the IP with a TTL, never the address.
- [x] The 11th Pro rebuild in a day gets 429 with "You've rebuilt your plan 10 times today. Try again tomorrow."
- [x] The Pro counter lives under `USER#<id>`, so account deletion removes it.
- [x] Without a client IP (local dev, tests), IP limits are off.
- [x] The packaged CloudFormation stage carries the throttle (`serverless package`, offline).

## Validation
- Standard. After deploy: `GET /api/health` still 200; a burst of ~200 parallel requests gets some 429s.

## Out of scope
- AWS WAF (per-IP blocking at the edge, ~$5–10/month): owner decision.
- Lambda reserved concurrency: on a new AWS account it can fail the deploy (unreserved minimum of 10).

## Build log
- `src/core/ratelimit.ts` (new core file), `auth.ts`, `events.ts`, `http.ts`, `handler.ts` (core files, changed on
  purpose); `src/app/routes.ts` (`POST /api/plan`); `serverless.yml` (`resources.extensions.HttpApiStage`).
- `tests/ratelimit.test.ts`: 6 tests for the criteria.
- `serverless package --stage prod` with dummy credentials (nothing sent to AWS):
  `HttpApiStage.DefaultRouteSettings = { ThrottlingRateLimit: 50, ThrottlingBurstLimit: 100 }`.
- Docs: `ARCHITECTURE.md` (HTTP API row, data items), `src/app/README.md` (`POST /api/plan`).
