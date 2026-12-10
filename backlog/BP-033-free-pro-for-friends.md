---
status: done
priority: 1
depends_on: []
design: []
---

# BP-033: Free Pro for friends with a coupon

## Why
The first testers are close friends on the prod URL. They should get Pro for free with a promo code,
without typing a card for a $0 subscription.

## Scope
- Stripe Checkout sends `payment_method_collection=if_required`, so a 100%-off promo code skips the card step.
  Promo codes were already accepted (`allow_promotion_codes`).
- README → Deploy: how the owner creates the coupon and promotion code in Stripe.

## Acceptance criteria
- [x] The checkout session request asks for a card only when one is required.
- [x] Promotion codes stay allowed.
- [x] README explains how to create and share the code and how to end it.

## Validation
- Standard. The owner checks once on prod: upgrade with the code, no card asked, Account shows Pro.

## Out of scope
- An admin route to grant Pro, or an in-app code field: Stripe's Checkout already has the code field.

## Notes
- Owner decided on 2026-12-10: friends get Pro free with a coupon.
- Prod needs `STRIPE_SECRET_KEY` and the webhook (`checkout.session.completed`) set, or the upgrade answers 503.

## Build log
- `src/core/billing.ts`: one Checkout parameter. Test in `tests/auth.test.ts` checks the request body with a mocked
  Stripe API.
