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

## Agents

Five Claude agents build and check the backlog in a loop. You stay in it at two gates: you mark tickets `ready`,
and you merge every PR. Each agent is one Markdown file in `.claude/agents/` (Claude Code subagent format),
used both by the automation below and by local Claude Code sessions.

```mermaid
flowchart LR
  R[you: ticket → ready] --> B[builder<br/>opens PR]
  B --> V[reviewer<br/>comments findings]
  B --> Q[qa<br/>tests it in a browser<br/>comments QA: Pass/Fail]
  Q --> M
  B --> U[ux<br/>mobile UX notes<br/>and ideas]
  U --> M
  W[weekly ux audit] -->|draft idea tickets| R
  V -->|findings| F[fixer<br/>small: fixes on PR<br/>big: draft ticket PR]
  V -->|none| M
  F --> M[you: merge]
  M -->|merge to main fires builder| B
```

| Agent | File | Runs | Can push |
|---|---|---|---|
| builder | `.claude/agents/builder.md` | cloud scheduled task "BarPath: build next backlog ticket": weekdays 08:00 (São Paulo) and after every merge to `main` | its own `claude/BP-*` branch |
| reviewer | `.claude/agents/reviewer.md` | `review` job in `.github/workflows/review.yml`, when a PR opens | no, comments only |
| fixer | `.claude/agents/fixer.md` | `fix` job in the same workflow, when the review has findings | the PR branch, and new ticket branches |
| qa | `.claude/agents/qa.md` | `.github/workflows/qa.yml`, when a PR that changes `src/` opens: browser tests at 390 and 1440 against the ticket's criteria and designs; screenshots in the run's `qa-report` artifact | no, comments only |
| ux | `.claude/agents/ux.md` | `.github/workflows/ux.yml`: on a PR that changes `src/`, a "UX: N notes, M ideas" comment judging the changed screens at 390 (reach, flow, glanceable session, clarity, feel); Mondays 08:00 (São Paulo) or Actions → UX → Run workflow, a whole-app audit that opens one PR of `draft` idea tickets; screenshots in the run's `ux-report` artifact | audit only: its own `claude/ux-audit-*` branch |

Run one locally from any Claude Code session in this repo, e.g. "use the qa agent on PR 83". It runs in the
background and reports back. Browser tests without an agent: `pnpm e2e` (`tests/e2e/`, also a CI job on every PR). The UX tour without
an agent: `pnpm ux` (screenshots of every screen and `tour.json` in `ux-report/`). A UX audit now: "use the ux
agent to audit".

The loop stops by itself: the builder does nothing when no ticket is `ready` or 3 `claude/*` PRs are open.

### Skills

Repeated workflows live in `.claude/skills/<name>/SKILL.md`. Local sessions load them on their own when a task
matches; the builder reads the one that fits its ticket.

| Skill | For |
|---|---|
| `add-3d-exercise` | an exercise gets the 3D figure and a how-to guide |
| `design-in-paper` | a new screen or UI change: Paper draft, owner approval, export to `designs/` |
| `release` | the `claude/release-<version>` PR and the owner's tag and deploy commands |
No agent can merge, push to `main` or deploy.

**Watch the loop:**
- Phone: the builder sends a push notification for every PR it opens.
- `gh pr list` or the PR tab: each PR carries the review summary and a "Review follow-up" comment.
- Builder runs and their logs: https://claude.ai/code/routines (or ask Claude "list runs of the builder").
- Reviewer and fixer runs: the repo's Actions tab, workflow "Code review".

**Pause it:** disable the scheduled task at https://claude.ai/code/routines (builder), or the "Code review"
workflow in the Actions tab (reviewer and fixer). Setting tickets back to `draft` also starves the builder.

**Run one by hand** in a local Claude Code session: "use the builder agent", "use the reviewer agent on
PR 25". `/agents` lists them.

**Add an agent:**
1. Write `.claude/agents/<name>.md`: frontmatter `name`, `description` (when to use it), `tools`
   (fewest that work) and `model` (`sonnet` unless it needs more), then its steps and a **Never** list.
   It reads `CLAUDE.md` for the project rules instead of repeating them.
2. Pick its trigger: a GitHub event → a job in a workflow under `.github/workflows/` with
   `anthropics/claude-code-action` and a prompt "Follow `.claude/agents/<name>.md` exactly" (copy the
   `review` job); a time or a merge → a cloud scheduled task (`/schedule` in Claude Code) with the same prompt.
3. Give it the narrowest permissions: `allowedTools` in the workflow, or `tools` in the frontmatter.
4. Add a row to the table above, in the same PR.

## Checks on every PR

- **CI** (`.github/workflows/ci.yml`): `pnpm lint && pnpm typecheck && pnpm test`.
- **Lint**: [Biome](https://biomejs.dev) (`biome.json`), recommended rules. `pnpm lint` fails on errors; warnings
  (mostly `any` in tests) show up but don't fail. The formatter is off for now.
- **Code review** (`.github/workflows/review.yml`): when a PR is opened or marked ready, a second Claude agent
  reviews it against `.claude/agents/reviewer.md` (TypeScript, Lambda/DynamoDB, project rules) and leaves inline comments
  plus a summary. It never pushes, approves or merges. It runs Sonnet 5.5, at most 15 turns and 10 minutes, and
  skips PRs that only change `backlog/`, `designs/` or Markdown files. Needs the repo secret `CLAUDE_CODE_OAUTH_TOKEN`
  (create it with `claude setup-token`); without it the job is skipped with a notice.
- **Review follow-up** (job `fix` in the same workflow, rules in `.claude/agents/fixer.md`): runs only when the review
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
the session cookie must sign a user in the way a browser does, then every check in `src/app/manifest.ts` runs with a throwaway `*@smoke.invalid` user, deleted at the end.
A failure prints `FAIL <check>: <why>` and exits 1. Run them alone with `pnpm smoke <stage|url>`.

Cognito and the daily job (0.7.0) need these statements in the `barpath-deploy` policy (added 2026-12-11).
Creating a pool can't be scoped, and pool ids are random, so the rest covers every pool in the account and
region. There's no `DeleteUserPool`, so a deploy can never remove the pool and its users:

```json
{ "Sid": "CognitoCreatePool", "Effect": "Allow", "Action": "cognito-idp:CreateUserPool", "Resource": "*" },
{ "Sid": "CognitoManagePool", "Effect": "Allow",
  "Action": ["cognito-idp:DescribeUserPool", "cognito-idp:UpdateUserPool", "cognito-idp:GetUserPoolMfaConfig",
             "cognito-idp:SetUserPoolMfaConfig", "cognito-idp:AddCustomAttributes", "cognito-idp:CreateUserPoolClient",
             "cognito-idp:DescribeUserPoolClient", "cognito-idp:UpdateUserPoolClient", "cognito-idp:DeleteUserPoolClient",
             "cognito-idp:TagResource", "cognito-idp:UntagResource", "cognito-idp:ListTagsForResource"],
  "Resource": "arn:aws:cognito-idp:us-east-1:<account-id>:userpool/*" },
{ "Sid": "DailyJobSchedule", "Effect": "Allow",
  "Action": ["events:PutRule", "events:DescribeRule", "events:DeleteRule", "events:PutTargets",
             "events:RemoveTargets", "events:TagResource", "events:UntagResource", "events:ListTagsForResource"],
  "Resource": "arn:aws:events:us-east-1:<account-id>:rule/mvp-calisthenics-coach-*" }
```

API Gateway permissions are only the HTTP verbs (`apigateway:GET`, `POST`...): there's no `apigateway:TagResource`.

After the first deploy, add a Stripe webhook pointing at `<api url>/api/billing/webhook` (events `checkout.session.completed`,
`customer.subscription.deleted`) and store its
signing secret as `/mvp/calisthenics-coach/<stage>/STRIPE_WEBHOOK_SECRET`.

Free Pro for testers: in Stripe → Product catalog → Coupons, create a coupon (100% off, duration
"Forever"), add a customer-facing promotion code to it (e.g. `FRIENDS`, optionally with a max number of
redemptions), and share the code. Checkout accepts promotion codes and asks for no card when the total is $0.
Deleting the coupon later doesn't end existing subscriptions; cancel them in Stripe to move testers back to Free.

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

