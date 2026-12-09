---
status: needs-design
priority: 1
depends_on: []
design: []
---

# BP-027: 7-day free Pro trial

## Why
$12.99/month up front is a big ask before someone has felt the adaptive plan. A trial lets them try Pro first.

## Scope
- Checkout adds `subscription_data[trial_period_days]=7` the first time a user upgrades; Stripe still collects
  the card, and the first charge happens on day 8 unless they cancel.
- One trial per account: `trialUsedAt` on the user's profile, set when the trial starts; later checkouts have no
  trial.
- The webhook handles `customer.subscription.created` / `updated` to store `trialEndsAt` (from `trial_end`).
  A trial that ends unpaid already arrives as `customer.subscription.deleted` → Free (existing code).
- UI: Pro prompts say "Start 7-day free trial" and "then $12.99/month, cancel anytime" when the user has no
  trial used; Account shows "Pro trial · N days left" while it runs.
- `src/core/billing.ts` changes (core file, needed for this).

## Acceptance criteria
- [ ] A first checkout creates a subscription with a 7-day trial; a second one (after cancel) has none (test
      on the Stripe request body).
- [ ] During the trial the user has Pro, and Account shows the days left.
- [ ] Pro prompts show the trial copy only to users who never had one.
- [ ] Webhook tests: subscription created/updated stores `trialEndsAt`; signature and idempotency unchanged.
- [ ] Matches the approved frames at 390px.

## Validation
- Standard, plus a Stripe test-mode run: checkout with a test card, check the trial in the Stripe dashboard.

## Out of scope
- Trials without a card, trial reminder emails (need BP-008), changing the price.

## Notes
- Owner action: add `customer.subscription.created` and `customer.subscription.updated` to the webhook
  endpoint's events in the Stripe dashboard.
- Terms (BP-010) should mention the trial.

## Build log
_Filled in by the agent in the PR._
