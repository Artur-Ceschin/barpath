---
status: draft
priority: 2
depends_on: []
design: []
---

# BP-044: Manage billing: cancel Pro and update the card

## Why
Pro users have no way to cancel or change their card from the app, so "cancel anytime" depends on writing to
us. Needed before the public launch and before a free trial (BP-027).

## Scope
- Account → Plan, for Pro users: a "Manage billing" button that opens the Stripe customer portal (cancel, update
  card, invoices) and comes back to Account.
- A route that creates a portal session for the signed-in user's Stripe customer (`src/core/billing.ts`, core
  file, needed for this).
- Canceling keeps Pro until the paid period ends; the existing `customer.subscription.deleted` webhook then
  moves the user to Free.

## Acceptance criteria
- [ ] A Pro user gets a portal link for their own customer; Free users and signed-out users can't (401 / 403).
- [ ] After canceling in the portal, Account still shows Pro until the period ends, then Free.
- [ ] Matches the approved frame at 390px.

## Validation
- Standard, plus a Stripe sandbox run: cancel in the portal, check the webhook moves the user to Free.

## Out of scope
- Building our own billing screens, refunds (BP-010 covers the policy).

## Notes
- Owner action: turn on the customer portal in the Stripe dashboard (Settings → Billing → Customer portal),
  sandbox first, then live.
- Needs a Paper frame for the Plan card with the button.

## Build log
_Filled in by the agent in the PR._
