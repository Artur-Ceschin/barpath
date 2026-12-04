---
status: draft
priority: 1
depends_on: []
design: []
---

# BP-008: Custom domain and sending email

## Why
The app lives at an `execute-api…amazonaws.com` URL: it looks untrustworthy at checkout, and the app
can't send email (needed for password reset, BP-009).

## Scope
- Owner: buy the domain and create a Route 53 hosted zone (or point the registrar's DNS there).
- ACM certificate + API Gateway custom domain for prod, in `serverless.yml` (core file: owner OK needed).
- Amazon SES: verify the domain (DKIM records), request production access, `MAIL_FROM` env var.
- `src/core` helper `sendEmail(to, subject, text)`, a stub in tests and dev.

## Acceptance criteria
- [ ] `https://<domain>/` serves the app; the old URL still works.
- [ ] `sendEmail` delivers to an outside inbox from prod; tests use the stub.
- [ ] Stripe success/cancel URLs and the webhook use the new domain.

## Validation
- Standard, plus a real email received from prod (owner checks).

## Out of scope
- Marketing email, newsletters.

## Notes
- Costs: domain ~$12/year, Route 53 zone $0.50/month, SES $0.10 per 1,000 emails.
- Owner decisions: the domain name; the From address (e.g. `coach@<domain>`).

## Build log
_Filled in by the agent in the PR._
