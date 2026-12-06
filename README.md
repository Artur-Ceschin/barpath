# BarPath

A calisthenics coach in your pocket: a sign-up baseline (max pull-ups and push-ups), a weekly plan
that adapts to your level, and a guided, step-by-step training session. Full spec: `SPEC.md`.
Approved mockups: `designs/`.

Started from the mvp-factory template (Node 22 / TypeScript, one AWS Lambda behind API Gateway,
one DynamoDB table, Stripe billing, Amazon Bedrock for AI). How it all fits together: `ARCHITECTURE.md`.

## Production

- **URL:** https://pd4x8dklef.execute-api.us-east-1.amazonaws.com
- **Version live:** `curl -s https://pd4x8dklef.execute-api.us-east-1.amazonaws.com/api/health`
- **Stack:** `mvp-calisthenics-coach-prod` in us-east-1; deployed by the owner with the `barpath-deploy` profile.

## Develop

```bash
pnpm install
pnpm dev                     # http://localhost:3000 — in-memory DB, stub AI
pnpm lint && pnpm typecheck && pnpm test
```

## Checks on every PR

- **CI** (`.github/workflows/ci.yml`): `pnpm lint && pnpm typecheck && pnpm test`.
- **Lint**: [Biome](https://biomejs.dev) (`biome.json`), recommended rules. `pnpm lint` fails on errors; warnings
  (mostly `any` in tests) show up but don't fail. The formatter is off for now.
- **Code review** (`.github/workflows/review.yml`): when a PR is opened or marked ready, a second Claude agent
  reviews it against `.github/review.md` (TypeScript, Lambda/DynamoDB, project rules) and leaves inline comments
  plus a summary. It never pushes, approves or merges. It runs Sonnet 5.5, at most 15 turns and 10 minutes, and
  skips PRs that only change `backlog/`, `designs/` or Markdown files. Needs the repo secret `CLAUDE_CODE_OAUTH_TOKEN`
  (create it with `claude setup-token`); without it the job is skipped with a notice.
- **Review follow-up** (job `fix` in the same workflow, rules in `.github/fix.md`): runs only when the review
  reports findings. A third agent checks each finding against the code, then: small ones in the PR's scope
  are fixed on the PR branch (one commit each, lint/typecheck/test run first); big ones become a `draft`
  ticket in a new `BP-<n>: … (ticket)` PR; false alarms get a one-line reason. It ends with a "Review
  follow-up" comment. Sonnet 5.5, at most 40 turns and 20 minutes. It never touches `main`, `.github/`,
  `serverless.yml` or `src/core/`. Its commits are pushed with the workflow token, so CI doesn't re-run on
  them (the agent runs the same checks first); push any commit of your own to re-run CI.

## Deploy

App name, price and Bedrock model come from `factory.app.json`. Each stage reads its secrets from
SSM under `/mvp/calisthenics-coach/<stage>/`. Create them once per stage (SecureString):

```bash
aws ssm put-parameter --type SecureString --name /mvp/calisthenics-coach/dev/JWT_SECRET  --value "$(openssl rand -base64 32)"
aws ssm put-parameter --type SecureString --name /mvp/calisthenics-coach/dev/ADMIN_TOKEN --value "$(openssl rand -base64 32)"
aws ssm put-parameter --type SecureString --name /mvp/calisthenics-coach/dev/STRIPE_SECRET_KEY --value sk_test_...
```

Then deploy (needs AWS credentials):

```bash
pnpm run deploy dev
```

The deploy ends with the smoke checks (`smoke.ts`): `/api/health` must report the `package.json` version,
then every check in `src/app/manifest.ts` runs with a throwaway `*@smoke.invalid` user, deleted at the end.
A failure prints `FAIL <check>: <why>` and exits 1. Run them alone with `pnpm smoke <stage|url>`.

After the first deploy, add a Stripe webhook pointing at `<api url>/api/billing/webhook` (events `checkout.session.completed`,
`customer.subscription.deleted`) and store its
signing secret as `/mvp/calisthenics-coach/<stage>/STRIPE_WEBHOOK_SECRET`.

## Releases

Every prod deploy is a numbered release. The version lives in `package.json`, shows at the bottom of
Account and in `GET /api/health`, and each release has a git tag `v<version>` on `main`.

- **Number:** `0.MINOR.PATCH` until public launch (then `1.0.0`). New feature: raise MINOR, reset PATCH.
  Fixes only: raise PATCH.
- **Release PR** (`claude/release-<version>`): bump `package.json`, add a `CHANGELOG.md` entry on top with
  the date and the user-facing `feat`/`fix` commits since the last tag
  (`git log v<last>..origin/main --no-merges --format=%s`). The owner merges it.
- **Tag and deploy** (owner, from an up-to-date `main` with no local changes):

```bash
git checkout main && git pull && git status --short   # must print nothing
git tag v0.3.0 && git push origin v0.3.0
AWS_PROFILE=barpath-deploy pnpm run deploy prod      # ends with "Smoke OK ... (v0.3.0)"
curl -s https://pd4x8dklef.execute-api.us-east-1.amazonaws.com/api/health   # "version":"0.3.0"
```

- **Roll back:** `git checkout v<previous>` and deploy that, then `git checkout main`.

## Alerts

Each stage has three CloudWatch alarms that post to the SNS topic `mvp-calisthenics-coach-<stage>-alerts`:
Lambda errors ≥ 1 in 5 minutes, API 5xx ≥ 5 in 5 minutes, Lambda p95 duration > 5 s. Subscribe your email
once per stage (the topic ARN is the `AlertsTopicArn` output of `osls info --verbose --stage <stage>`), then
click the confirmation link AWS emails you:

```bash
aws sns subscribe --topic-arn <AlertsTopicArn> --protocol email --notification-endpoint <your email>
```

Test the path end to end (an email should arrive within a few minutes):

```bash
aws cloudwatch set-alarm-state --alarm-name mvp-calisthenics-coach-<stage>-lambda-errors \
  --state-value ALARM --state-reason "alert test"
```

