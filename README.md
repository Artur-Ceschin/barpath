# BarPath

A calisthenics coach in your pocket: a sign-up baseline (max pull-ups and push-ups), a weekly plan
that adapts to your level, and a guided, step-by-step training session. Full spec: `SPEC.md`.
Approved mockups: `designs/`.

Started from the mvp-factory template (Node 22 / TypeScript, one AWS Lambda behind API Gateway,
one DynamoDB table, Stripe billing, Amazon Bedrock for AI).

## Develop

```bash
pnpm install
pnpm dev                     # http://localhost:3000 — in-memory DB, stub AI
pnpm typecheck && pnpm test
```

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

After the first deploy, add a Stripe webhook pointing at `<api url>/api/billing/webhook` (events `checkout.session.completed`,
`customer.subscription.deleted`) and store its
signing secret as `/mvp/calisthenics-coach/<stage>/STRIPE_WEBHOOK_SECRET`.
