# Customer inbox staging acceptance

Scope: issue #65 contact and inbox persistence, per the [Building Memo](../governance/BUILDING_MEMO.md). This change does not make product, discount, or upload edits durable, does not import historic local snapshots, and does not authorize production promotion.

## Prerequisites for an isolated staging environment

1. Apply the additive customer-message access migration to a disposable staging Supabase project/branch and secure it as you would other customer data. Do not use customer or payment records.
2. Provision a different, non-superuser, non-owner login for each environment. Its only inherited application role should be `fynnest_contact_writer`, with no service role, `BYPASSRLS`, role-creation, or other write access. Independently review effective grants and confirm that login can insert only permitted customer-message columns and cannot select, update, delete, or read admin membership or commerce data. Do not grant this role to `anon`, `authenticated`, or any identity shared with a browser.
3. Store the login connection string as server-only `CUSTOMER_MESSAGES_DATABASE_URL`, scoped to the same database as the project's public Supabase URL. Use the [Supabase session pooler or a supported direct connection](https://supabase.com/docs/guides/database/connecting-to-postgres) with TLS and a certificate trusted by the runtime. TLS certificate verification is mandatory; the app ignores URL query options. Validate certificate and hostname against the designated staging endpoint. Do not use transaction pooling without verifying its timeout behavior. Never send the value through chat or paste it into Git or build logs.
4. Configure both Clerk-to-Supabase third-party token verification and the staging app admin account. The user must pass existing app admin authorization **and** have the same Clerk subject recorded in `private.admin_memberships`. Verify membership separately: RLS can correctly return an empty list for a signed-in user without a database membership, rather than return a database error. Leave the private membership table inaccessible to browser roles.
5. Configure Turnstile Siteverify, correct staging hostname and the action `contact`. Production-style app mode fails closed if Turnstile is not configured. No real customer data or credentials enter local tests or PR logs.

## Test the whole flow before closing the inbox portion of #65

- From a signed-out browser, submit a synthetic valid inquiry at `/contact` after Turnstile. Confirm the 201 response has a receipt only, no personal details echoed.
- Reopen the app in a separate browser process and use the staging Clerk admin account. Verify the same receipt is in `/admin` and changes to status and notes survive reload; test delete only on the synthetic fixture.
- Check a signed-out admin call and a signed-in non-admin call are rejected, and confirm a separate ordinary Clerk identity cannot read or change the fixture through RLS. Check that browser roles cannot insert directly into the table.
- Verify a deliberately unconfigured isolated deployment returns a non-successful contact response and that the admin dashboard keeps its other tabs usable when the inbox data service is unavailable. Never unset production credentials or protection to perform this check.

An existing local snapshot is not a migration source unless reviewed and approved separately. The change itself does not delete snapshot rows or import any fixture messages. If staging fails, keep contact writes disabled until a fix is verified; reverting the application to the old file-backed contact write path would reintroduce false delivery receipts. Do not roll back by reopening browser insert grants or dropping the inbox table.
