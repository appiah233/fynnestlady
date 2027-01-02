# Active Work

## 2026-10-28T16:02:00Z Codex — PR-55-RELEASE-CONFLICTS

Task ID: PR-55-RELEASE-CONFLICTS / issue #56
Branch: fix/56-release-sync
Role: Release branch coordination
Objective: Bring merged main history back into dev so release PR #55 can compare without coordination-file conflicts.
Business outcome: Restore a reviewable dev-to-main release path while preserving the Building Memo's protected branch governance.
Scope: Merge origin/main into a branch from origin/dev and preserve both coordination histories.
Non-goals: Direct push to dev/main, release merge, production deployment, or unrelated code changes.
Files expected: docs/coordination/ACTIVE_WORK.md and docs/coordination/HANDOFFS.md.
Dependencies: PR #47 already merged to main; PR #54 already merged to dev; protected PR review for this sync.
Conflicts checked: Only the two coordination files conflict; main has no entries in the conflicting regions, so dev entries are retained.
Status: Two coordination conflicts resolved in draft PR #57. Required merge-commit review pending; PR metadata corrected for inspection.

## 2026-10-28T15:42:00Z Codex — REFERENCE-HOMEPAGE

Task ID: REFERENCE-HOMEPAGE / issue #53
Branch: feature/53-reference-homepage
Role: DesignAgent perspective and storefront implementation
Objective: Adapt the supplied beauty storefront reference into the Fynnestlady home page.
Business outcome: Give shoppers a clear, image-led path from brand introduction to verified products, following the Building Memo.
Scope: Home page hero, two campaign panels, featured product hierarchy, supporting responsive styles, and original campaign photography.
Non-goals: New product claims, invented catalogue items, checkout changes, or production deployment.
Files expected: src/app/page.tsx, src/components/sections/hero.tsx, src/components/sections/featured-products.tsx, src/components/sections/campaign-tiles.tsx, src/app/globals.css, public/images/campaign-*.png, coordination records.
Dependencies: Existing verified catalogue, existing shop filters, owner-supplied visual reference.
Conflicts checked: Clean dev checkout and current origin/dev; no concurrent local changes.
Status: In progress. Design review: keep live text accessible, use original editorial imagery, preserve brand palette and verified product names/prices, maintain mobile reading order and 44px actions.

## 2026-10-28T14:24:57Z Codex

Task ID: PR-47-NO-GEMINI-EVIDENCE
Branch: fix/47-release-feedback
Role: Engineering control-plane maintainer
Objective: Remove the unavailable Gemini API dependency from PR evidence after the owner's explicit instruction, while preserving deterministic gates and protected merges.
Business outcome: Restore a usable review and release path without requiring an API key, consistent with the Building Memo's correctness and evidence requirements.
Scope: Evidence workflow, trusted role verdicts, governance decision and coordination records, PR #50.
Non-goals: Production deployment, direct branch pushes, fabricated model reviews, and disabling other required checks.
Files expected: .github/workflows/evidence-publisher.yml, scripts/bot.mjs, scripts/bot-evidence.mjs, docs/architecture/ADR/ADR-014-engineering-bot.md, docs/coordination/DECISIONS.md, docs/coordination/HANDOFFS.md.
Dependencies: Owner review of governance exception; required checks; GitHub protection on dev and main.
Conflicts checked: PR #50 owns the review fixes; current dev controller requires Gemini output and must be updated before its evidence gate can pass.
Status: In progress.


## 2026-10-26T17:04:34Z FynnestladyEngineeringBot

Task ID: SPRINT-1-INTEGRATION
Branch: feature/fynnestlady-visual-storefront (shared integration workspace; specialist branches #8-#12 already exist)
Role: Orchestrator; DesignAgent, DatabaseAgent, SecurityAgent, StorefrontAgent, and independent TestingAgent assigned bounded work
Objective: Resume the owner-authorized first sprint and integrate executable design, application, Supabase, security, and testing foundations.
Business outcome: A verifiable store foundation following the building memo, without fabricated catalogue or live payments.
Scope: Existing unfinished work, application foundation, design primitives, database migrations, security tests, CI gates, and integration evidence.
Non-goals: Production deployment, live Paystack, production customer data, bypassing branch protection.
Files expected: `src/**`, `supabase/**`, `tests/**`, `docs/design/**`, `docs/architecture/**`, `docs/testing/**`, `.github/workflows/database-gate.yml`, `scripts/**`.
Dependencies: Design specifications before storefront UI; database contracts before commerce/auth; independent TestingAgent verdict before dev merge.
Conflicts checked: Existing dirty worktree preserved; specialist branches and worktrees inspected. Shared files serialized. Git metadata is read-only in this workspace and GitHub CLI credentials are invalid.
Status: In progress; local integration and verification. Remote PR and protected dev merge pending authenticated bot operation.

## 2026-10-26T16:05:00Z TestingAgent

Task ID: SPRINT1-TEST-001 / issue #12
Branch: feature/12-testing-foundation (from dev)
Role: Independent verification owner
Objective: Define Sprint 1 acceptance before integration and verify specialist output at exact commits.
Business outcome: The building memo's mobile, security, and correctness requirements become observable gates.
Scope: Design, database, architecture, and security acceptance; PR and CI inspection.
Non-goals: Implementing or approving my own feature work; merging or production deployment.
Files expected: docs/testing/SPRINT_1_ACCEPTANCE.md, docs/coordination/ACTIVE_WORK.md, docs/coordination/HANDOFFS.md, docs/coordination/PR_INSPECTIONS.md.
Dependencies: Issues #8–#11 and integrated application; disposable database and browser test environment.
Conflicts checked: Other agents own app, UI, migration, and security implementation. This branch writes only testing and coordination records.
Status: Complete; Sprint 1 acceptance contract and Playwright shell spec defined.

## 2026-10-26T13:00:00Z DesignAgent

Task ID: SPRINT1-DESIGN-001
Branch: feature/8-design-system (from dev)
Role: Design system and UX owner
Objective: Establish an executable mobile-first visual system from the supplied Fynnestlady logo.
Business outcome: Consistent, accessible customer interfaces that support clear discovery and purchase decisions, following the building memo.
Scope: Brand asset, semantic CSS tokens, base styles, reusable controls, and design specifications.
Non-goals: Catalogue content, backend contracts, routing, and checkout logic.
Files expected: src/app/globals.css, src/components/ui/**, public/brand/**, docs/design/**.
Dependencies: ArchitectAgent imports globals.css and installs the application/toolchain; StorefrontAgent consumes the components; TestingAgent independently verifies them.
Conflicts checked: ArchitectAgent owns package/layout/page and explicitly handed globals.css to DesignAgent. Other streams own schema and security. Source logo was untracked in the original worktree.
Status: Complete; visual system and primitives integrated.

## 2026-10-26T12:19:47Z Codex

Task ID: BOT-CONTROL-001
Branch: feature/fynnestlady-engineering-bot
Role: Bot control-plane coordinator with ArchitectAgent, ProductAgent, DatabaseAgent, SecurityAgent, DesignAgent, and independent TestingAgent reviews
Objective: Implement and validate the Fynnestlady Engineering Bot control plane on a branch from dev.
Business outcome: Automate issue-to-dev engineering work through a dedicated GitHub App while preserving protected-branch gates.
Scope: GitHub App manifest, Gemini CLI workflows and prompts, deterministic controllers and tests, policy reconciliation, and non-production validation.
Non-goals: Production deployment, live Paystack, production database operations, and weakening branch protection.
Files expected: .github/**, scripts/**, tests/**, docs/**.
Dependencies: GitHub App installation, Gemini API secret (GEMINI_API_KEY), Vercel/Supabase development access, required branch review policy.
Conflicts checked: Existing dev/main at 3565162; only pre-existing untracked logo.jpeg. Existing owner-only merge governance conflicts with the new bot instruction and requires explicit reconciliation.
Status: In progress.

## 2026-10-21T16:22:55Z Codex

Task ID: M0-FOUNDATION-001
Branch: docs/project-foundation
Role: Foundation coordinator documenting ArchitectAgent, ProductAgent, DatabaseAgent, SecurityAgent, DesignAgent, TestingAgent, and PR-bot perspectives
Objective: Establish Milestone 0 architecture, governance, product, brand, security, testing, and repository controls.
Business outcome: Give Eric Appiah Owusu a coherent, reviewable foundation before feature implementation.
Scope: Documentation, templates, validation scripts/workflows, and read-only PR inspection foundation.
Non-goals: Application features, AWS/S3/database changes, Paystack implementation, deployment, merge.
Files expected: Root policy files, `docs/**`, `.github/**`, and `scripts/**`.
Dependencies: Owner review; future GitHub settings; future technology verification.
Conflicts checked: Repository contained only `.git`; no existing commits or files.
Status: Complete; awaiting owner review.
Completed: Milestone 0 documentation, governance, coordination, mandatory `dev`/`main` delivery model, templates, validation/security workflows, and PR inspection foundation.
Evidence: Repository inspection, foundation validator, whitespace check, Prettier YAML parse, actionlint semantic workflow validation, scans, Git status, and commit evidence recorded in the handoff/final report.
Tests: Foundation artifact validation and workflow linting passed. No application tests exist because application implementation is intentionally out of scope.
Risks: Large documentation set may contain link or consistency errors; decisions are proposals.
Blockers: None.
Decisions required: See `DECISIONS.md`.
Next owner: Eric Appiah Owusu.
Next action: Review the foundation PR and pending decisions; do not begin Milestone 1 until authorized.

## 2026-10-26T15:52:48Z ArchitectAgent

Task ID: S1-ARCH-001
Branch: feature/10-app-foundation
Role: Application architecture and foundation
Objective: Create runnable Next.js 15 application and Supabase client boundaries.
Business outcome: Establish executable, maintainable store foundation per Building Memo.
Scope: Package configuration, app entry, Supabase client factories, environment validation, foundation tests.
Non-goals: Storefront UX, database schema, authentication flows, production deployment.
Files expected: package.json, lockfile, next/TypeScript/Tailwind configuration, src/app/layout.tsx, src/app/page.tsx, src/lib/supabase/**, src/lib/env.ts, tests.
Dependencies: DesignAgent globals.css and primitives; DatabaseAgent schema contracts.
Conflicts checked: Isolated worktree from dev; DesignAgent owns globals.css, primitives, brand assets.
Status: In progress.

## 2026-10-28T14:29:04Z Codex — PR-47-NO-GEMINI-EVIDENCE checkpoint

Branch: fix/47-release-feedback
Status: No-key evidence controller implemented in PR #50; required CI pending. Trusted dev controller remains the bootstrap dependency.
Next action: Inspect all current required checks and request a one-time owner decision only if the old Gemini gate is the sole blocker.

## 2026-10-28T14:49:48Z Codex — PR-47-REVIEW-FOLLOWUP

Task ID: PR-47-REVIEW-FOLLOWUP / issue #51
Branch: fix/51-release-review-followup
Role: Engineering control-plane maintainer
Objective: Address two current CodeRabbit findings on release PR #47 after the no-key controller reached dev.
Business outcome: Preserve consistent issue traceability and reliable independent-review eligibility under the Building Memo.
Scope: Production-gate issue syntax and complete merge-controller PR review pagination.
Non-goals: Production promotion, branch protection changes, and unrelated application behavior.
Files expected: .github/workflows/production-gate.yml, scripts/bot.mjs, coordination records.
Dependencies: PR #47, existing production hold and owner review, required checks on follow-up PR.
Conflicts checked: PR #50 merged into dev at 3ccbdbb; this branch starts from that commit. Existing CodeRabbit threads 4402007897 and 4402007924 track these findings.
Status: Implementation in progress.

## 2026-12-20 — Fynnest Lady storefront hardening

Task ID: Issue #68
Branch: security/68-storefront-hardening
Role: Implementation
Objective: Apply a maintainable browser security baseline to the currently deployed product surface.
Business outcome: Reduce browser-side risk without changing browsing or purchase intent flows, following the Building Memo.
Scope: Next.js 15 patch, response headers, and regression assertions.
Non-goals: Payment enablement, schema or storefront UI changes, provider configuration, deployment.
Files expected: next.config.ts, package manifests, tests/security, tests/e2e, and coordination records.
Dependencies: Independent security review, protected dev integration, and separate release review.
Conflicts checked: Open storefront PR #67 does not modify the framework config, dependency manifests, or security tests.
Status: Implemented on a feature branch for draft review only.

## 2026-12-20 — Dexta — Issue #72 / PR #73 dev merge race

Branch: fix/72-bot-merge-unstable-race
Role: Implementation verification
Objective: Let the existing trusted dev controller proceed when GitHub's aggregate state is unstable but all explicit gates pass.
Business outcome: Restore protected development merging without weakening release safeguards, per the Building Memo.
Scope: Merge eligibility, regression tests, and correcting the PR base from main to dev.
Non-goals: Live merge, branch-protection edits, review or evidence waivers, deployment, and changes to workflows or credentials.
Files expected: scripts/bot-core.mjs, tests/bot-core.test.mjs, coordination records.
Dependencies: ADR-011, ADR-014, independent exact-head approval and branch protection. The current controller loads from trusted dev.
Conflicts checked: Existing branch is one commit ahead of dev; changes are isolated to bot controls and tests.
Status: In progress.

## 2026-12-20 — Dexta rollback guard

Task ID: Issue #25
Branch: fix/25-verify-active-production-deployment
Role: Implementation
Objective: Guard automatic rollback by deployment identity rather than commit age.
Business outcome: Restore failed releases without moving traffic away from another deployment, in line with the Building Memo.
Scope: Rollback controller, workflow serialization, safety tests, and runbook.
Non-goals: Enable production, provision credentials or change existing release gates, run a live rollback, change the database, or modify storefront behavior.
Files expected: scripts/bot.mjs, scripts/rollback-core.mjs, .github/workflows/bot-rollback.yml, tests/rollback-core.test.mjs, runbook and coordination records.
Dependencies: Current dev, Vercel alias metadata, independently reviewed GitHub PR.
Conflicts checked: Isolated branch; no storefront, bot merge-gate, or release PR edits.
Status: In progress.

## 2026-12-20 — Dexta — #65 catalogue mutation safety

Task ID: #65 catalogue mutation safety
Branch: fix/65-catalogue-write-safety
Role: Implementation, scoped to catalogue routes
Objective: Stop hosted admin product mutations and uploads from reporting success against a non-durable store.
Business outcome: Do not mislead store staff or surface lost changes as success, consistent with the Building Memo.
Scope: Allow existing fixture writes only in unconfigured local development; return a clear failure otherwise.
Non-goals: Database permissions, schema, inventory, checkout, product publication, UI changes, deployment, and the parallel contact/inbox remediation.
Files expected: Product mutation and upload routes, catalogue write guard, focused tests, coordination records.
Dependencies: Durable catalogue and product-media contract remains a separate review with Architecture, Database, Security, Product and Testing.
Conflicts checked: This branch avoids shared admin page, auth internals, contact, inbox, and database paths.
Status: Implementing a reversible safety guard; not a claim of durable CRUD or issue completion.

## 2026-12-20 — Dexta — #65 durable customer messages

Branch: fix/65-durable-customer-messages
Role: Application implementation
Objective: Persist contact submissions and inbox management durably instead of accepting them into an instance-local file.
Business outcome: A customer receipt corresponds to a durable inquiry and authorized staff can find it, consistent with the Building Memo.
Scope: Bounded server API, insert-only database credential, Clerk-authenticated inbox RLS, and existing inbox error state.
Non-goals: Product, discount or upload persistence; new UI layouts; payments; changes to production or credentials; importing old local fixtures.
Files expected: Contact and admin-inbox route/data modules; additive migration; database and route checks; configuration notes.
Dependencies: Clerk third-party auth and provisioned admin membership; separate hosted per-environment insert credential and configured Turnstile; DatabaseAgent/SecurityAgent/TestingAgent review.
Conflicts checked: Started from clean dev at 3ecac3f after #67. The parallel rollback work changes bot deployment code, not message routes or policies.
Status: Implementation and local verification; independent review pending.

## 2026-12-23 — Dexta — Issue #117
Branch: fix/117-nova-gold-shop-hero
Role: Implementation; responsive design assessment before edit (independent gate review pending).
Objective: Replace the top catalogue hero with the owner-supplied Nova Gold portrait while preserving existing navigation and copy.
Business outcome: Show the real campaign photo and keep product and face readable on all devices, following the Building Memo.
Scope: Catalogue hero on home and shop; static photo, responsive layout, focused browser regression.
Non-goals: Global footer, catalogue records, product claims, payments, authentication, database, or deployment settings.
Files expected: public/images/hero-nova-gold.jpg, src/components/shop/catalog-browser.tsx, tests/e2e/mobile-hero.spec.ts, coordination records.
Dependencies: Current dev at 46bcfe1, existing image component, protected development and release gates.
Conflicts checked: Open dependency PRs are unrelated; no direct push to protected branches.
Design assessment: The portrait cannot be used as a full-width landscape crop without losing the bottle or face. Preserve its native aspect ratio, position copy separately, use existing neutral surface and CTAs, and test smallest viewport and the desktop breakpoint.
Status: Implemented on an isolated branch; gate review and responsive checks in progress; no production change.

## 2026-12-23 — Dexta — Issue #120
Branch: fix/120-revert-nova-gold-hero
Role: Implementation; protected bot review pending.
Objective: Restore the pre-#119 hero as explicitly requested by the owner.
Business outcome: Previous Home and Shop campaign and responsive layout restored.
Scope: Restore exact previous image reference, hero component and browser test; remove the new portrait from the deployed tree.
Non-goals: Admin, inbox, insights, catalogue storage, checkout, database, auth, global footer or security settings.
Files expected: public/images/hero-nova-gold.jpg, src/components/shop/catalog-browser.tsx, tests/e2e/mobile-hero.spec.ts, coordination records.
Dependencies: Current dev at 42f4905 and main at 5a93b31; protected CI and release gates.
Conflicts checked: #119 only changed the hero, its test and these records.
Status: Previous production deployment #111 restored and verified; source revert pending merge.

## 2026-12-30 — Dexta — Issue #123 — Admin command centre
Branch: feature/123-admin-command-centre
Role: Implementation with pre-edit design assessment; independent design and testing review pending.
Objective: Turn Control House into an actionable, responsive shop-management dashboard following the Building Memo.
Scope: Admin dashboard, insights presentation, direct stock/inbox filters, responsive regression; existing authorized operations only.
Non-goals: Authentication, database, payment activation, customer tracking changes, storefront design, production deployment.
Design assessment: Use the brand's burgundy and warm neutrals, clear sidebar/mobile sections, prominent daily operational metrics and direct action links. Preserve truthful unavailable/disabled states, opt-in analytics wording, keyboard tab focus, touch targets and responsive manager forms. No charts based on fabricated data.
Dependencies: Existing admin role gate, managers, and aggregate reporting. Rollback: revert the isolated UI change; no migrations or configuration changes.
Status: Local implementation complete. Unit suite 67 passed, 1 opt-in skipped; lint/typecheck and production build passed using the existing Outfit font from a local test fixture because Google Fonts was unreachable. Four viewport checks and keyboard/insights checks passed; hosted signed-in data and independent protected review remain pending.

## 2026-12-30 — Dexta — Issue #125 — Privacy policy
Branch: feature/125-privacy-policy
Role: Implementation with pre-edit design/security assessment; protected independent review pending.
Objective: Publish a readable, public privacy notice and footer link to support the existing account experience and Google OAuth brand verification, consistent with the Building Memo.
Business outcome: Customers can understand data use, manage optional analytics and contact the shop about their rights.
Scope: Static server-rendered privacy page, existing footer link and public browser regression.
Non-goals: Change OAuth credentials/scopes, analytics collection or storage, domain configuration, payments, admin authorization, or migrations.
Design assessment: Restrained berry/neutral palette, readable single-column text, semantic section headings, explicit contact links, no external scripts or new controls; check navigation and reflow at 320/390/1440px.
Dependencies: Owner confirmed Fynnestlady as legal name and approved existing domain and publication through dev then main. Storefront contact routes and optional analytics control already exist. Physical address and exact operational retention schedule are not yet confirmed.
Conflicts checked: Current dev c71e7c6; main/dev tree difference is the previously tested admin UI redesign. No shared logic changes.
Rollback: Revert scoped page and footer link through the protected gates; no migration or provider changes.
Status: Implemented and locally verified. Lint, typecheck, production build and 67 unit checks passed (1 opt-in skipped); all 5 public privacy browser/security checks passed, including keyboard navigation and 320/390/768/1440px reflow. Independent CI and live verification pending.

## 2026-12-30 — Dexta — Issue #128 — Catalogue full-page editor
Branch: feature/128-catalogue-full-page-editor
Role: Implementation with pre-edit design assessment; protected independent design/testing review pending.
Objective: Replace the cramped listing form modal with a spacious catalogue editing view, following the Building Memo.
Business outcome: Admins can see, read and edit product details without a narrow nested scrollbar.
Scope: ProductManager and dashboard navigation only; responsive layout, grouped fields, persistent save/cancel, focus and navigation protection, regression tests.
Non-goals: Product content, API contracts, authentication, database/storage policy, checkout, payment, security protections or unrelated dashboard sections.
Files expected: ProductManager, AdminDashboard, admin browser regression, coordination records.
Design assessment: A dedicated catalogue view with a clear back action, wide desktop details/photography columns, full-width product information and tall text areas; collapse to readable single-column at smaller viewports; sticky action row stays available without trapping focus. Preserve native destructive confirmation, existing brand palette, field labels and validation. Explicit discard on workspace navigation protects unsaved edits.
Dependencies: Current dev a570fbb; existing fixture API and production protected gates.
Conflicts checked: Current open dependency PRs do not alter catalogue UI logic. No branch protection changes.
Rollback: Revert the scoped UI/test commit; no data or schema rollback.
Status: Implementation and local fixture tests in progress.
Final scope amendment: Scoped CSS and the global BackToTop marker suppress only the overlapping floating button while the catalogue editor is open. The editor action bar uses equal-width mobile actions; storefront behavior is unchanged.
Validation: Prior full 15-case local run passed (12 checked-in admin/editor browser tests plus two previews and a real isolated fixture create/edit/reload). Final build passed including lint/type checks; final seven-case browser rerun passed all four viewport sizes, both previews and the real fixture create/edit/reload. No production data written. Protected independent review and deployment pending.

## 2026-12-30 — Dexta — Issue #130 — Protected release sequencing
Branch: feature/130-protected-release-sequencing
Role: Implementation; architecture/security and testing assessment; independent protected review pending.
Objective: Resolve failed run #86 without bypassing production evidence, preserving Building Memo and ADR-014.
Scope: Separate read-only dev baseline/PR creation from trusted exact-head production validation and guarded merge; bind the evidence manifest to its PR and run; require exact current production gate and independent approval in merge-main; feed existing accessibility test dependencies without production credentials.
Non-goals: No direct main push, branch rule changes, bypass, credential expansion outside existing repo-scoped App, database migrations, checkout/payment/auth or unrelated application changes.
Dependencies: Dev b0ccfdd (PR #129), current independent checks, GitHub App, protected production gate and owner review. Bot release is active; it failed closed on missing artifact before opening a PR.
Conflicts checked: Open dependency PRs unrelated; latest dev tree exactly equals the tested catalogue editor tree. New release controller must itself pass independent dev and main review. Current main workflow can be manually dispatched from reviewed dev if old default-branch event wiring cannot trigger it; never submit a merge with missing gate or approval.
Rollback: A protected revert of the workflow/controller patch; if a defect is suspected, stop promotion and report.
Status: Implementation and regression testing underway.

## 2027-01-02T08:19:00Z Dexta — catalogue TLS recovery

Task ID: Issue #134 / PR #135
Branch: fix/134-catalogue-supabase-ca
Role: Implementation and release coordination
Objective: Restore durable catalogue connectivity while retaining full TLS hostname and certificate verification.
Business outcome: Existing shop admins can manage products and images without weakening access controls, consistent with the [Building Memo](../governance/BUILDING_MEMO.md).
Scope: Catalogue-only database CA option, fixture regression coverage, configuration and runbook, three dev-only audit patches.
Non-goals: Changes to product content, checkout, payment, RLS, branch protection or unrelated shop features.
Files expected: src/lib/data/catalogue-durable.server.ts, scripts/testing/rehearse-durable-catalogue.mjs, .env.example, docs/testing/DURABLE_CATALOGUE.md, package-lock.json and coordination records.
Dependencies: Exact managed Supabase CA and least-privilege login, required bot checks, protected release from reviewed main.
Conflicts checked: Issue #134 is dedicated to this repair. Superseded PR #133 is closed unmerged; PR #135 is the sole replacement. Current dev/main history differs and protected release review remains required.
Status: This entry records the investigation and implementation checkpoint retrospectively. Actual TLS 1.3, wrong-host rejection and a restricted read-only connection verified; all six active products preserved. Latest bot inspection flagged missing PR headings, not a code failure. Hosted signed-in edit/upload and protected promotion remain pending.

## 2027-01-02T09:15:00Z Dexta — catalogue private preview recovery

Task ID: Issue #137
Branch: fix/137-catalogue-media-info
Role: Database policy and release coordination
Objective: Restore actual image previews following protected durable catalogue activation.
Business outcome: Admins can upload and preview images without publishing unapproved files; aligns with the Building Memo.
Scope: Two catalogue-only SELECT policies add exactly `object.get_authenticated_info` alongside existing `object.get_authenticated` under the same publication/exact-admin predicate. Database assertion coverage and documentation.
Non-goals: Public bucket, broad access, object listing, signed URLs, overwrite, deletion, new identities, product edits, checkout or release protection changes.
Files expected: supabase/migrations/20270102091455_catalogue_image_download_info_operation.sql, supabase/tests/durable_catalogue_assertions.sql, docs/testing/DURABLE_CATALOGUE.md, coordination entry.
Dependencies: #136 reviewed main deployed; user explicitly approved scoped policy operation; full protected review required to mirror actual approved production migration in Git.
Conflicts checked: Issue #137 is bounded to catalogue Storage SELECT policies; preceding #135/#136 merged. No direct permanent branch push.
Status: Production owner-approved policy applied; verified actual private test upload, persisted bytes and authenticated 32×32 preview; anonymous download/info blocked and listing empty. No production listing image was changed. Isolated SQL assertions and protected repository migration review pending.


## 2027-01-02T09:36:00Z — Issue #143 protected branch sync

Task ID: #143
Branch: fix/143-main-dev-sync
Role: Release coordination
Objective: Preserve reviewed dev content and incorporate main ancestry before release PR #140.
Business outcome: Restore a reviewable release with every protection intact.
Scope: Ancestry merge of exact main 7610df7 into exact dev 06f2f23; append-only coordination.
Non-goals: Direct protected branch push, payment activation, deployment or weakened compliance.
Files expected: docs/coordination/ACTIVE_WORK.md only.
Dependencies: Compare confirms main tree has zero file changes since common base 333f27e; protected dev review and CI.
Conflicts checked: Main has no content delta from the common ancestor; four dev catalogue mirror files remain unchanged.
Status: Prepared for protected review; no production changes.

## 2027-01-02 — Issue #147 — Pixel-embedded media watermark

Branch: security/147-image-watermark
Role: Implementation; security, database and design assessment; independent review pending.
Objective: Apply the owner's literal fynnestlady.com attribution to downloaded storefront photography, following the Building Memo.
Business outcome: Images remain visibly branded even outside the website.
Scope: Bundled photos (including legacy public aliases), sanitized uploads, protected catalogue publication, tests and operational documentation.
Non-goals: DRM, logo redesign, product copy, payment, production deployment, branch protections, external image fetching.
Design assessment: Restrained high-contrast translucent watermark inside the photo, not a CSS overlay or obstruction of key product details.
Security assessment: New upload bytes are decoded, dimension-bounded, metadata-stripped and stamped before storage; previously unmarked files cannot become public. No raw new upload is stored. Direct object reads retain existing RLS boundaries.
Database assessment: Additive version column, default untrusted, narrow insert grant, no data deletion; migration refuses existing active legacy media before restricting reads.
Dependencies: Current dev; production read-only audit found six active bundled paths and one unattached test media record. Vercel remains paused; coordinate schema rollout before deployment.
Conflicts checked: Shipping/payment changes are distinct; no dependency or workflow changes.
Status: Implementation underway; independent testing and owner review remain required.
Evidence: 78 unit tests passed (one opt-in native database test skipped); lint and typecheck passed. Embedded PostgreSQL replayed all 11 migrations and all four assertion scripts. Verified the marked product image visually and tested JPEG/PNG/WebP pixel contrast. CI and hosted verification are still pending; no deployment or production migration.

## 2027-01-02 — Issue #149 — Full-image watermark refinement
Branch: security/149-tiled-watermark
Role: Implementation; visual/security assessment and independent review pending.
Objective: Replace the single mark with lighter repeated diagonal attribution across the complete photographic surface as requested by the owner, consistent with the Building Memo.
Business outcome: More discreet brand treatment with attribution retained in ordinary image crops and saved copies.
Scope: Existing raster derivatives regenerated from pre-watermark photos, reusable server-side compositor and raster tests. Preserve prior schema and media authorization.
Non-goals: New database migration, additional dependencies, deployment, branding redesign, payment or branch protection changes.
Design assessment: Smaller evenly spaced staggered diagonal marks, low opacity, contrasting outline on light or dark backgrounds.
Dependencies: PR #148 merged into dev d828553; use original pre-#148 source bytes to avoid double watermarking. No previous watermark version has been released.
Status: In progress.
Evidence: Regenerated 22 raster paths from the unmarked pre-#148 commit, not the first stamped copies; inspected a product visually. 78 unit tests passed (one native database opt-in skipped), including quadrant-level pixel coverage and low-opacity area assertions. Lint passed. No production changes.

## 2027-01-02 — Issue #151 — Watermark delivery cache
Branch: fix/151-watermark-cache
Role: implementation; design/security and regression assessment.
Objective: Ensure the revised full-image watermark from merged #150 is delivered when saved, including optimized images; follows Building Memo.
Scope: Add deterministic versioned delivery URL for six bundled products, campaign photos and legacy aliases in storefront/admin presentation only. Keep product database paths canonical, preserve logos and unique durable upload URLs. Test cache-key handling and actual download.
Evidence prompting fix: Direct local download matched new shaded asset, but old Next optimizer URL returned cached first-version image. Use a distinct source query key rather than depending on purge timing.
Non-goals: no schema, production changes, cache purge on live, or deployment.
Dependency: #150 merged into dev fc6236d; no release yet.
Status: In progress.

## 2027-01-02 — Issue #153 — Improve watermark legibility
Owner feedback: the light 22% watermark is too faint. Per the Building Memo, preserve product detail and actual raster attribution.
Scope: Increase opacity to 43%, enlarge the repeating text and strengthen the dark outline; regenerate all 22 existing derivatives from trusted original bytes and change the bundled cache key to tile-2. No schema, dependencies, live deployment or unrelated UI changes.
Security and design: permanent raster marking, stronger contrast on light and dark backgrounds, bounded coverage; no changes to upload access control or RLS. No DRM guarantee.
Verification: Test real downloads and light/dark synthetic images alongside the standard gates. Rollback: revert only this scoped revision through protected review; retain embedded watermark and RLS. Vercel stays paused.
