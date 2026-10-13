# Mamihub transactional email

Previously only email verification and password reset were sent, as plain text. Checkout had no buyer/seller notification.

The shared `MailModule` now provides one `MailService` to Auth and Orders. All four emails contain branded Vietnamese HTML plus plain-text alternatives: verification OTP, password reset, buyer order confirmation, and seller new-order notification. Templates use the Mamihub pink palette, preferred project font stacks with email-safe fallbacks, a responsive table layout, and inline styles for the main content. No images, remote font dependencies, JavaScript or third-party template service were added.

## Delivery

- `OrdersService.create` starts notifications only after the authoritative checkout transaction commits. Serializable transaction retries cannot send repeated emails for the same created order.
- `OrderMailService` reads the saved order and account email addresses from PostgreSQL. A buyer receives the full order; each seller receives only their own items and allocated totals from the existing fulfillment calculation. Client-supplied totals or recipient addresses are never used.
- Buyer action links to `/orders/:id`; seller action links to `/profile?tab=orders`, both under configured `FRONTEND_URL` and existing authenticated routes.
- Current checkout is COD. Email confirms order placement and waiting for seller confirmation, not successful payment.
- Sending is asynchronous after commit, with at most three SMTP deliveries in parallel. Email failures are caught and logged as predefined events without email addresses, OTPs, reset links, passwords or raw SMTP errors. They cannot turn a committed order into a failed checkout.
- This MVP does not have a persistent email queue or automatic retry. A server shutdown while delivery is pending can lose that notification; SMTP delivery failure does not guarantee inbox receipt. No outbox table, database migration or new dependency was introduced.

OTP generation, expiration, cooldown and attempt limits remain in AuthService. Reset remains a token link. Only the presentation changed. OTP expiration is displayed in Vietnamese (e.g. `15 phút`), and code/link confidentiality guidance is included. Names, product names, order IDs and HTML link attributes are escaped; action URLs allow HTTP(S), without credentials, on the configured frontend origin.

## Configuration

Existing backend settings are reused: `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM_NAME`, `MAIL_FROM_EMAIL`, `FRONTEND_URL`, `EMAIL_VERIFICATION_EXPIRES_IN`, `PASSWORD_RESET_EXPIRES_IN`. Use the deployed frontend URL when deployed; a localhost frontend link only works on the developer's machine. Do not commit SMTP credentials. No real recipient email was sent by the implementation/test tools.

## Verification and preview

```powershell
npx vitest run src/modules/mail src/modules/orders src/modules/coupons
npm test
npx tsc --noEmit
npm run lint
npm run build
# Requires the already installed frontend Playwright package; renders synthetic data only.
node test/render-mail-previews.mjs
```

Preview HTML/PNG files are written to ignored `.temp/mail-previews/`: `otp`, `reset`, `buyer`, `seller`, at 375px and 780px. Rendering asserts no horizontal overflow. Browser screenshots are local visual checks, not proof of Gmail/Outlook rendering or live SMTP delivery. SMTP is mocked in all mail/order unit tests and existing application/browser fixtures.

Main files: `src/modules/mail/mail.templates.ts`, `mail.service.ts`, `mail.module.ts`, `mail.service.spec.ts`; `src/modules/orders/order-mail.service.ts`, `order-mail.spec.ts`, `orders.service.ts`, `orders.module.ts`; `src/modules/auth/auth.module.ts`; updated test mail doubles in `test/app.e2e-spec.ts` and `test/browser-server.mjs`; preview script `test/render-mail-previews.mjs`.

Executed on 2026-10-08: focused mail/orders/coupons suite 50 passed, 16 opt-in tests skipped; full `npm test` 444 passed, 21 opt-in tests skipped; typecheck, build and lint passed (existing warnings outside these changes). All four templates rendered at both widths with no overflow, with buyer desktop and OTP/reset/seller mobile screenshots visually inspected. Backend API returned 200. One SMTP `verify()` completed successfully with configured credentials; **zero real emails were sent** by the tools. SMTP authentication readiness does not prove a message reaches an inbox.
