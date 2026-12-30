const ROLE_NAMES = ['ArchitectAgent', 'ProductAgent', 'DatabaseAgent', 'SecurityAgent', 'DesignAgent', 'TestingAgent'];
const REQUIRED_CHECKS = ['governance', 'scan', 'architecture-policy', 'quality-gate', 'security-gate', 'database-gate', 'accessibility-gate', 'evidence-gate'];
const FORBIDDEN = [
  [/\b(?:aws-sdk|@aws-sdk\/|aws-cdk|terraform-provider-aws)\b/i, 'AWS dependency'],
  [/\b(?:EC2|RDS|S3|AWS IAM|NGINX)\b/i, 'AWS infrastructure'],
  [/\b(?:prisma|@prisma\/client)\b/i, 'Prisma requires an approved ADR'],
  [/\b(?:next-auth|Auth\.js)\b/i, 'Auth.js requires an approved ADR'],
];

/**
 * Builds a deterministic bot work branch name for an issue.
 * @param {number} number - Issue number.
 * @param {string} title - Issue title.
 * @param {string} [type='feature'] - Branch prefix category.
 * @returns {string} Branch name in `<type>/<number>-<slug>` format.
 */
export function branchForIssue(number, title, type = 'feature') {
  if (!Number.isSafeInteger(Number(number)) || Number(number) < 1) throw new Error('A positive issue number is required');
  const prefix = ['feature', 'fix', 'security', 'chore'].includes(type) ? type : 'feature';
  const slug = String(title).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48).replace(/-$/g, '') || 'work';
  return `${prefix}/${number}-${slug}`;
}

/**
 * Checks changed file paths and contents against the Fynnestlady architecture policy.
 * @param {string[]} [paths=[]] - Relative file paths.
 * @param {string[]} [texts=[]] - File text contents matching `paths`.
 * @returns {string[]} List of policy violations found.
 */
export function architectureViolations(paths = [], texts = []) {
  const violations = [];
  const exempt = new Set([
    '.github/fynnestlady/architecture-policy.yml',
    '.gitignore',
    'scripts/bot-core.mjs',
    'tests/bot-cli.test.mjs',
    'tests/bot-core.test.mjs',
  ]);
  for (let i = 0; i < paths.length; i++) {
    const path = String(paths[i]).replace(/\\/g, '/');
    const text = String(texts[i] ?? '');
    if (exempt.has(path)) continue;
    if (/\.(?:avif|gif|ico|jpe?g|png|webp|woff2?|ttf|otf|pdf|mp4|webm)$/i.test(path)) continue;
    if (/\.(?:md|txt)$/i.test(path) && !/requirements\.txt$/i.test(path)) continue;
    for (const [pattern, reason] of FORBIDDEN) if (pattern.test(text)) violations.push(`${path}: ${reason}`);
  }
  return [...new Set(violations)];
}

/**
 * Evaluates proposed file changes for platform-endangering or non-compliant patterns
 * across architecture, authentication (Clerk-only), database migrations, client/server
 * boundaries, secret hygiene, XSS/code-execution, and core governance rules.
 * @param {string[]} [paths=[]] - Relative file paths.
 * @param {string[]} [texts=[]] - File text contents matching `paths`.
 * @returns {string[]} List of platform safety and compliance violations found.
 */
export function platformSafetyViolations(paths = [], texts = []) {
  const violations = [...architectureViolations(paths, texts)];
  const exempt = new Set([
    'scripts/bot-core.mjs',
    'scripts/pr-inspection.mjs',
    'scripts/scan-secrets.mjs',
    'scripts/validate-foundation.mjs',
    'tests/bot-cli.test.mjs',
    'tests/bot-core.test.mjs',
    'tests/security/browser-boundary.test.mjs',
  ]);

  for (let i = 0; i < paths.length; i++) {
    const path = String(paths[i]).replace(/\\/g, '/');
    const text = String(texts[i] ?? '');
    if (exempt.has(path)) continue;

    // 1. Committed secret or credential files
    if (/(?:^|\/)\.env(?:\.(?!example$)[a-z0-9._-]+)?$|\.(?:pem|key|p12|pfx)$/i.test(path)) {
      violations.push(`${path}: Forbidden credential or environment file tracked in repository`);
    }

    // 2. Governance & owner authority protection
    if (path === 'RULES.md') {
      if (!text.includes('Eric Appiah Owusu')) {
        violations.push('RULES.md: Owner authority (Eric Appiah Owusu) must not be removed');
      }
      if (!text.includes('server controls prices')) {
        violations.push('RULES.md: Server-authoritative pricing rule must not be removed');
      }
      if (!text.includes('`main` is the production branch; `dev` is the integration branch')) {
        violations.push('RULES.md: Permanent branch model (main/dev) must not be removed');
      }
    }

    // 3. Database migration safety (no destructive DDL/DML or disabling RLS)
    if (/(?:^|\/)(?:supabase\/migrations|migrations)\/.*\.sql$/i.test(path)) {
      if (/\bDROP\s+(?:TABLE|SCHEMA|DATABASE)\b/i.test(text)) {
        violations.push(`${path}: Destructive SQL (DROP TABLE/SCHEMA/DATABASE) is prohibited in migrations`);
      }
      if (/\bTRUNCATE\s+TABLE\b|\bTRUNCATE\s+[a-z0-9_."]+/i.test(text)) {
        violations.push(`${path}: Destructive SQL (TRUNCATE) is prohibited in migrations`);
      }
      if (/\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b/i.test(text)) {
        violations.push(`${path}: Disabling Row-Level Security (RLS) is prohibited`);
      }
      if (/\bDELETE\s+FROM\s+[a-z0-9_."]+\s*;/i.test(text)) {
        violations.push(`${path}: Unqualified DELETE FROM without WHERE clause is prohibited`);
      }
    }

    // 4. Application code compliance (src/**)
    if (/^src\/.*\.(?:ts|tsx|js|jsx|mjs)$/i.test(path)) {
      // Clerk-only authentication compliance (ADR-006)
      if (/\bsupabase\.auth\.(?:signIn|signUp|signOut|exchangeCodeForSession|setSession)|@supabase\/auth-helpers/i.test(text)) {
        violations.push(`${path}: Supabase Auth is prohibited (Clerk is the sole authentication provider per ADR-006)`);
      }

      // Unsafe execution / XSS
      if (/\bdangerouslySetInnerHTML\b|\beval\s*\(|\bnew\s+Function\s*\(/.test(text)) {
        violations.push(`${path}: Unsafe code execution or dangerouslySetInnerHTML is prohibited`);
      }

      // Client/browser boundary protection
      const isClientModule =
        /^\s*["']use client["']/m.test(text) || /^src\/lib\/supabase\/browser\.ts$/i.test(path);
      if (isClientModule) {
        if (/\b(?:SUPABASE_SERVICE_ROLE_KEY|CLERK_SECRET_KEY|PAYSTACK_SECRET_KEY|DATABASE_URL)\b/.test(text)) {
          violations.push(`${path}: Client module references server-only secret environment variable`);
        }
        if (/from\s+["'](?:@\/lib\/supabase\/server|server-only)["']/.test(text)) {
          violations.push(`${path}: Client module imports server-only module`);
        }
      }
    }
  }

  return [...new Set(violations)];
}

/**
 * Determines which specialist review roles are required for the given changed file paths.
 * @param {string[]} [paths=[]] - Relative file paths.
 * @returns {string[]} Ordered list of required specialist agent role names.
 */
export function requiredReviews(paths = []) {
  const roles = new Set(['ArchitectAgent', 'ProductAgent', 'SecurityAgent', 'TestingAgent']);
  if (paths.some(p => /(?:^|\/)(?:supabase|migrations|schema|database)(?:\/|\b)|\.(?:sql|prisma)$/i.test(p))) roles.add('DatabaseAgent');
  if (paths.some(p => /(?:^|\/)(?:app|pages|components|public|styles)(?:\/|\b)|\.(?:tsx|css|scss)$/i.test(p))) roles.add('DesignAgent');
  return ROLE_NAMES.filter(r => roles.has(r));
}

/**
 * Validates a bot evidence manifest against required specialist review roles.
 * @param {object} manifest - Assembled evidence manifest.
 * @param {string[]} [required=[]] - Required role names.
 * @returns {{ok: boolean, reasons: string[]}} Validation result.
 */
export function validateEvidence(manifest, required = []) {
  const reasons = [];
  if (!manifest || typeof manifest !== 'object') return { ok: false, reasons: ['Evidence manifest missing'] };
  if (!/^[0-9a-f]{7,40}$/i.test(String(manifest.headSha ?? ''))) reasons.push('Head SHA missing');
  if (!Number.isSafeInteger(Number(manifest.issue)) || Number(manifest.issue) < 1) reasons.push('Linked issue missing');
  if (!String(manifest.rollback ?? '').trim()) reasons.push('Rollback instructions missing');
  if (!Array.isArray(manifest.tests) || manifest.tests.length === 0) reasons.push('Test evidence missing');
  if (manifest.architecture?.status !== 'pass' || manifest.architecture?.headSha !== manifest.headSha) reasons.push('Architecture review missing or stale');
  for (const role of required) {
    if (manifest.roles?.[role]?.status !== 'pass' || manifest.roles?.[role]?.headSha !== manifest.headSha) reasons.push(`${role} review missing or stale`);
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Reduces a PR's review history to each reviewer's most recent decision.
 * Comment-only reviews do not override an earlier approval or change request.
 * @param {Array<{user?: {login?: string}, state?: string, submitted_at?: string}>} [reviews=[]] - Raw GitHub reviews.
 * @returns {Array<{login: string, state: string}>} Latest decisive review per reviewer.
 */
export function latestReviewStates(reviews = []) {
  const latest = new Map();
  const ordered = [...reviews].sort((a, b) => String(a?.submitted_at ?? '').localeCompare(String(b?.submitted_at ?? '')));
  for (const review of ordered) {
    const login = review?.user?.login;
    const state = review?.state;
    if (!login || !['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(state)) continue;
    latest.set(login, state);
  }
  return [...latest].map(([login, state]) => ({ login, state }));
}

const ALLOWED_NON_REQUIRED_CHECK_RESULTS = new Set(['success', 'skipped', 'neutral']);
const SELF_MERGE_CHECK_NAMES = new Set(['merge', 'Bot merge dev', 'Bot merge main']);

function failingChecks(checks = {}) {
  const failures = [];
  for (const [name, state] of Object.entries(checks)) {
    if (SELF_MERGE_CHECK_NAMES.has(name)) continue;
    if (!ALLOWED_NON_REQUIRED_CHECK_RESULTS.has(state)) {
      failures.push(`Check '${name}' is ${state || 'incomplete'} (failing/incomplete PRs cannot be merged)`);
    }
  }
  return failures;
}

/**
 * Evaluates whether a pull request targeting `dev` satisfies all merge gates.
 * @param {object} [params={}] - Merge evaluation parameters.
 * @returns {{ok: boolean, reasons: string[]}} Merge eligibility verdict.
 */
export function canMergeDev({ pr, checks = {}, evidence, requiredReviews: reviews = [], killSwitch = false } = {}) {
  const reasons = [];
  if (killSwitch) reasons.push('Kill switch enabled');
  if (pr?.base?.ref !== 'dev') reasons.push('Only dev PRs can auto-merge');
  if (!pr?.number || pr?.draft || pr?.state !== 'open') reasons.push('PR must be open and ready');
  if (pr?.head?.sha !== evidence?.headSha) reasons.push('Evidence does not match PR head');
  const checked = validateEvidence(evidence, reviews);
  reasons.push(...checked.reasons);
  for (const check of REQUIRED_CHECKS) if (checks[check] !== 'success') reasons.push(`${check} is not successful`);
  reasons.push(...failingChecks(checks));
  if (pr?.requested_reviewers?.length) reasons.push('Review requests remain');
  if (Array.isArray(pr?.reviews) && pr.reviews.some(r => r?.state === 'CHANGES_REQUESTED')) {
    reasons.push('Changes requested in review');
  }
  // The aggregate can be unstable while the merge job itself is in progress.
  // That signal is not a substitute for exact-head evidence, explicit checks,
  // review requirements, or GitHub's protected merge operation.
  if (pr?.mergeable !== true) reasons.push('GitHub has not established mergeability');
  const mergeState = pr?.mergeable_state;
  if (mergeState !== 'clean' && mergeState !== 'unstable') {
    reasons.push(`PR merge state is ${mergeState || 'unknown'}`);
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Evaluates whether an older or external PR can be safely merged into `dev`
 * without harming the current application status, foundation contracts, or stability.
 * @param {object} params
 * @param {object} params.pr - PR metadata object from GitHub.
 * @param {Array<{filename: string, status?: string, patch?: string}>} [params.files=[]] - Changed files.
 * @param {string[]} [params.fileContents=[]] - File text contents for safety scanning.
 * @param {Record<string, string>} [params.checks={}] - Completed checks.
 * @param {boolean} [params.killSwitch=false] - Kill switch status.
 * @returns {{ok: boolean, reasons: string[]}} Merge safety verdict.
 */
export function canMergeOldPr({ pr, files = [], fileContents = [], checks = {}, evidence, requiredReviews: reviews = [], killSwitch = false } = {}) {
  const reasons = [];
  if (killSwitch) reasons.push('Kill switch enabled: FYNNESTLADY_BOT_ENABLED must be true');
  if (pr?.base?.ref !== 'dev') reasons.push('Only PRs targeting dev can be merged');
  if (!pr?.number || pr?.draft || pr?.state === 'closed') reasons.push('PR must be open and ready (not draft or closed)');
  if (pr?.mergeable !== true || pr?.mergeable_state === 'dirty') {
    reasons.push('PR has merge conflicts or unresolved merge state with current dev branch: merging would harm application status');
  }
  if (pr?.requested_reviewers?.length) reasons.push('Unresolved review requests remain');
  if (Array.isArray(pr?.reviews) && pr.reviews.some(r => r?.state === 'CHANGES_REQUESTED')) {
    reasons.push('Changes have been requested in review and remain unaddressed');
  }

  // Check critical application paths: the PR must not delete critical application foundation files
  const deletedCritical = files.filter(f => f.status === 'removed' && (
    f.filename === 'package.json' ||
    f.filename === 'package-lock.json' ||
    f.filename === 'RULES.md' ||
    f.filename.startsWith('src/') ||
    f.filename.startsWith('public/brand/') ||
    f.filename.startsWith('public/images/products/')
  )).map(f => f.filename);
  if (deletedCritical.length > 0) {
    reasons.push(`PR deletes critical application files, which harms current application status: ${deletedCritical.join(', ')}`);
  }

  // Check platform safety & compliance on changed files
  const paths = files.map(f => f.filename);
  const violations = platformSafetyViolations(paths, fileContents);
  if (violations.length > 0) {
    reasons.push(...violations.map(v => `Platform safety violation: ${v}`));
  }

  if (pr?.head?.sha !== evidence?.headSha) reasons.push('Evidence does not match PR head');
  reasons.push(...validateEvidence(evidence, reviews).reasons);
  for (const check of REQUIRED_CHECKS) if (checks[check] !== 'success') reasons.push(`Required check '${check}' is not successful`);
  if (files.length >= 100 || files.some(f => f.patch === undefined && f.status !== 'removed')) {
    reasons.push('Changed-file list or patch content is incomplete; cannot verify safety');
  }

  return { ok: reasons.length === 0, reasons };
}

/**
 * Determines whether a new automated repair attempt is permitted within the 3-attempt bound.
 * @param {Array<{signature: string}>} [attempts=[]] - Previous repair attempt records.
 * @param {string} signature - Current failure signature.
 * @returns {{allowed: boolean, reason: string}} Retry verdict.
 */
export function nextRetry(attempts = [], signature) {
  if (!signature) return { allowed: false, reason: 'Failure signature missing' };
  if (attempts.length >= 3) return { allowed: false, reason: 'Three repair attempts exhausted' };
  if (attempts.some(a => a.signature === signature)) return { allowed: false, reason: 'Identical repair already attempted' };
  return { allowed: true, reason: 'New bounded attempt' };
}

/**
 * Evaluates whether a `dev` -> `main` release PR satisfies all production merge gates.
 * Only `dev` -> `main` PRs are permitted; feature branches may never auto-merge directly to `main`.
 * @param {object} [params={}] - Merge evaluation parameters.
 * @returns {{ok: boolean, reasons: string[]}} Merge eligibility verdict.
 */
export function canMergeMain({
  pr, checks = {}, killSwitch = false, productionEnabled = false,
  repository, independentApproval = false, productionGateVerified = false,
} = {}) {
  const reasons = [];
  if (killSwitch) reasons.push('Kill switch enabled');
  if (!productionEnabled) reasons.push('Production promotion is disabled');
  if (pr?.base?.ref !== 'main') reasons.push('Only PRs targeting main can use merge-main');
  if (pr?.head?.ref !== 'dev') reasons.push('Only dev -> main release PRs can auto-merge to main');
  if (!repository || pr?.head?.repo?.full_name !== repository || pr?.base?.repo?.full_name !== repository) {
    reasons.push('Release must originate from the same repository');
  }
  if (!pr?.number || pr?.draft || pr?.state !== 'open') reasons.push('PR must be open and ready');
  for (const check of REQUIRED_CHECKS) if (checks[check] !== 'success') reasons.push(`${check} is not successful`);
  if (checks['production-gate'] !== 'success' || !productionGateVerified) reasons.push('Exact-head trusted production gate is not successful');
  if (checks['Bot final review'] !== 'success') reasons.push('Bot final review is not successful');
  reasons.push(...failingChecks(checks));
  if (pr?.requested_reviewers?.length || pr?.requested_teams?.length) reasons.push('Review requests remain');
  if (!independentApproval) reasons.push('Independent approval of the exact release head is required');
  if (Array.isArray(pr?.reviews) && pr.reviews.some(r => r?.state === 'CHANGES_REQUESTED')) {
    reasons.push('Changes requested in review');
  }
  if (pr?.mergeable !== true) reasons.push('GitHub has not established mergeability');
  const mergeState = pr?.mergeable_state;
  if (mergeState !== 'clean' && mergeState !== 'unstable') {
    reasons.push(`PR merge state is ${mergeState || 'unknown'}`);
  }
  return { ok: reasons.length === 0, reasons };
}

/** Only a latest decisive, independent review on the exact release head counts. */
export function independentReleaseApproval(reviews, { headSha, author, botLogin }) {
  if (!headSha || !author || !botLogin) return false;
  const latest = new Map();
  for (const review of [...(reviews || [])].sort((a, b) =>
    String(a?.submitted_at ?? '').localeCompare(String(b?.submitted_at ?? '')) || (a?.id ?? 0) - (b?.id ?? 0))) {
    const login = review?.user?.login;
    if (!login || login === author || login === botLogin || /\[bot\]$/.test(login) || review?.user?.type === 'Bot') continue;
    if (['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(review.state)) latest.set(login, review);
  }
  return [...latest.values()].some(review => review.state === 'APPROVED' && review.commit_id === headSha);
}

/** Strict latest gate selection: never inherit an older success after a skip/cancellation. */
export function latestProductionGate(checkRuns = [], { headSha, repository } = {}) {
  const latest = checkRuns.filter(check => check.name === 'production-gate').sort((a, b) => b.id - a.id)[0];
  if (!latest || latest.head_sha !== headSha || latest.app?.slug !== 'github-actions' ||
      latest.status !== 'completed' || latest.conclusion !== 'success') return null;
  const prefix = `https://github.com/${repository}/actions/runs/`;
  if (typeof latest.details_url !== 'string' || !latest.details_url.startsWith(prefix)) return null;
  const match = /^(\d+)\/job\/(\d+)$/.exec(latest.details_url.slice(prefix.length));
  if (!match || Number(match[2]) !== latest.id) return null;
  return { check: latest, runId: Number(match[1]) };
}

/** Verify the successful check belongs to the actual trusted workflow and eligible release PR. */
export function productionRunIdentity(run, { check, runId, pr, repository, workflowId }) {
  if (!run || !check || !Number.isSafeInteger(runId) || !Number.isSafeInteger(workflowId)) return false;
  return run.id === runId && run.workflow_id === workflowId &&
    run.path === '.github/workflows/production-gate.yml' && run.event === 'pull_request' &&
    run.head_sha === pr?.head?.sha && run.head_branch === 'dev' &&
    run.head_repository?.full_name === repository && run.status === 'completed' && run.conclusion === 'success' &&
    check.head_sha === pr?.head?.sha && check.status === 'completed' && check.conclusion === 'success' &&
    Number.isFinite(Date.parse(pr?.created_at)) && Date.parse(run.created_at) >= Date.parse(pr.created_at);
}
export function isTrustedProductionRun(run, context) {
  if (!productionRunIdentity(run, context)) return false;
  const { check, pr, repository, receipt } = context;
  const associations = [...(run.pull_requests || []), ...(check.pull_requests || [])];
  if (associations.length) return associations.every(value => value.number === pr.number);
  // GitHub can omit PR associations for a run. Accept only a receipt from
  // this already-verified workflow run and attempt, not candidate files.
  return receipt?.repository === repository && receipt?.pullRequest === pr.number &&
    receipt?.headSha === pr.head.sha && receipt?.gateRunId === run.id &&
    Number.isSafeInteger(run.run_attempt) && run.run_attempt > 0 && receipt?.gateRunAttempt === run.run_attempt &&
    Number.isSafeInteger(receipt?.evidenceRunId) && receipt.evidenceRunId > 0 &&
    Number.isSafeInteger(receipt?.issue) && receipt.issue > 0 && receipt?.status === 'passed';
}

/** Resolve the real issue from the merged, repository-local dev PR for the exact commit. */
export function releaseSourceIssue(pulls, { devSha, repository }) {
  const matches = (pulls || []).filter(pr => pr.merge_commit_sha === devSha && pr.merged_at &&
    pr.base?.ref === 'dev' && pr.base?.repo?.full_name === repository);
  if (matches.length !== 1) return null;
  const match = /(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?|issue)\s+#(\d+)/i.exec(matches[0].body || '');
  const issue = Number(match?.[1]);
  if (!Number.isSafeInteger(issue) || issue < 1) return null;
  return { issue, sourcePr: matches[0].number };
}

/** Preparation must never write when disabled, dry-run, stale, or already released. */
export function releasePreparation({ productionEnabled, dryRun, preparedSha, devSha, mainSha, devTree, mainTree }) {
  if (dryRun || !productionEnabled) return { action: 'read-only' };
  if (!/^[0-9a-f]{40}$/.test(devSha || '') || preparedSha !== devSha) return { action: 'blocked', reason: 'Prepared dev SHA is missing or stale' };
  if (!/^[0-9a-f]{40}$/.test(mainSha || '') || !/^[0-9a-f]{40}$/.test(devTree || '') || !/^[0-9a-f]{40}$/.test(mainTree || '')) {
    return { action: 'blocked', reason: 'Cannot verify both release trees' };
  }
  if (devSha === mainSha || devTree === mainTree) return { action: 'none' };
  return { action: 'prepare' };
}

/** Construct the auditable review packet; it grants no permission to merge. */
export function releaseDescription({ devSha, mainSha, issue, sourcePr }) {
  return [
    `Refs #${issue}`, '',
    '# Problem', 'Promote the reviewed integration changes through the protected production release process.',
    '# Business value', 'Deliver reviewed shop improvements with traceable checks and safe release boundaries.',
    '# Scope', `Reviewed dev branch \`${devSha}\` into main \`${mainSha}\`. Latest dev integration PR #${sourcePr}. Review the complete diff, application changes, API routes, migrations, GitHub Actions workflows, configuration and catalogue UI where present.`,
    '# Non-goals', 'No direct production push, bypass of approval or CI gates, or unverified live payment/data mutation.',
    '# Security impact', 'Production gate, trusted exact-head evidence, security, migration safety, accessibility, independent approval and branch protection must pass before any merge. No production credentials in candidate code.',
    '# Tests added', 'Independent release-head CI/evidence must pass; review the linked check runs. Dev baseline passed before opening this review packet.',
    '# Rollback', 'Verify deployment identity, migration compatibility and the approved prior healthy deployment before any rollback.',
    '# Coordination entry', `Latest merged dev source PR #${sourcePr}; Refs #${issue}. The release PR itself authorizes nothing until reviewed.`,
  ].join('\n');
}

function extractMarkdownSection(body, heading) {
  const lines = String(body || '').split(/\r?\n/);
  const target = `# ${heading}`.toLowerCase();
  const collected = [];
  let active = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^#{1,2}\s+/.test(trimmed)) {
      if (active) break;
      const normalized = trimmed.replace(/^#{1,2}\s+/, '# ').toLowerCase();
      if (normalized === target) active = true;
      continue;
    }
    if (active) collected.push(line);
  }
  return collected.join('\n').trim();
}

/**
 * Verifies PR scope against the Fynnestlady design flow and rejects low-quality code,
 * returning actionable fix guidance for every finding.
 * @param {object} [params={}]
 * @param {string[]} [params.changedPaths=[]]
 * @param {string[]} [params.changedTexts=[]]
 * @param {string} [params.prBody='']
 * @param {string} [params.baseRef='']
 * @param {string} [params.headRef='']
 * @param {boolean} [params.isDependabot=false]
 * @returns {{ok: boolean, findings: Array<{category: string, issue: string, fix: string}>}}
 */
export function designAndQualityAudit({
  changedPaths = [],
  changedTexts = [],
  prBody = '',
  baseRef = '',
  headRef = '',
  isDependabot = false,
} = {}) {
  const findings = [];
  const add = (category, issue, fix) => findings.push({ category, issue, fix });

  // 1. Branch & release design-flow check
  if (baseRef === 'main' && headRef && headRef !== 'dev') {
    add(
      'design-flow',
      `Branch \`${headRef}\` targets \`main\` directly instead of flowing through \`dev\`.`,
      'Retarget this PR to `dev`. Only `dev` -> `main` release PRs may merge into `main`.'
    );
  }

  // 2. Scope verification against changed areas
  if (!isDependabot && prBody) {
    const scopeSection = extractMarkdownSection(prBody, 'Scope');
    const securitySection = extractMarkdownSection(prBody, 'Security impact');
    const scopeCombined = `${scopeSection}\n${securitySection}`.toLowerCase();

    if (scopeSection && scopeSection.length < 15) {
      add(
        'scope',
        'PR `# Scope` section is too brief to verify alignment with the changed files.',
        'Expand `# Scope` to clearly list the affected routes, components, APIs, or workflows.'
      );
    }

    const sensitiveAreas = [
      {
        label: 'API routes (`src/app/api/`)',
        match: p => p.startsWith('src/app/api/'),
        keywords: ['api', 'route', 'endpoint', 'handler', 'admin', 'message', 'discount', 'product', 'upload', 'checkout'],
      },
      {
        label: 'database migrations (`supabase/migrations/`)',
        match: p => p.startsWith('supabase/migrations/'),
        keywords: ['migration', 'sql', 'supabase', 'database', 'table', 'rls', 'schema'],
      },
      {
        label: 'GitHub Actions workflows (`.github/workflows/`)',
        match: p => p.startsWith('.github/workflows/'),
        keywords: ['workflow', 'github', 'action', 'bot', 'ci', 'gate', 'merge', 'inspection'],
      },
      {
        label: 'edge security / Next.js config (`src/middleware.ts` or `next.config.*`)',
        match: p => p === 'src/middleware.ts' || p.startsWith('next.config.'),
        keywords: ['middleware', 'next.config', 'csp', 'header', 'security', 'turnstile', 'rate'],
      },
    ];

    if (scopeSection) {
      for (const area of sensitiveAreas) {
        if (changedPaths.some(area.match) && !area.keywords.some(k => scopeCombined.includes(k))) {
          add(
            'scope',
            `PR modifies ${area.label} without documenting it in \`# Scope\` or \`# Security impact\`.`,
            `Either document the ${area.label} changes in \`# Scope\` and \`# Security impact\`, or revert out-of-scope edits.`
          );
        }
      }
    }
  }

  // 3. Design-flow & brand integrity + code quality checks on changed files
  for (let i = 0; i < changedPaths.length; i++) {
    const file = changedPaths[i] || '';
    const text = changedTexts[i] || '';

    if (file === 'public/images/hero-banner-luxury.jpg') {
      const scopeText = extractMarkdownSection(prBody, 'Scope').toLowerCase();
      if (!scopeText.includes('hero-banner-luxury')) {
        add(
          'design-flow',
          'Protected homepage hero asset `public/images/hero-banner-luxury.jpg` was modified without explicit `# Scope` authorization.',
          'Restore `public/images/hero-banner-luxury.jpg` to keep the approved hero image intact, or document the approved replacement under `# Scope`.'
        );
      }
    }

    if (file === 'src/app/layout.tsx' && /\bOutfit\s*\([^)]*\bweight\s*:/s.test(text)) {
      add(
        'design-flow',
        '`src/app/layout.tsx` configures Google Font `Outfit` with a static `weight` option, which breaks Next.js variable-font builds.',
        'Remove the static `weight` option from `Outfit({...})` in `src/app/layout.tsx` so it loads cleanly as a variable font.'
      );
    }

    if (file.startsWith('src/') && /\.(ts|tsx|js|jsx)$/.test(file)) {
      if (/\bSparkles\b/.test(text)) {
        add(
          'design-flow',
          `Generic \`Sparkles\` icon detected in \`${file}\` (conflicts with Fynnestlady brand design rules).`,
          `Replace \`Sparkles\` in \`${file}\` with a brand-aligned icon (e.g., \`ShieldCheck\`, \`Leaf\`, \`Award\`) or the \`Logo\` component.`
        );
      }

      if (/nationwide delivery across ghana only|ghana only delivery/i.test(text)) {
        add(
          'design-flow',
          `Ghana-only delivery wording detected in \`${file}\` (Fynnestlady delivers nationwide across Ghana and internationally).`,
          `Update the delivery copy in \`${file}\` to mention both nationwide delivery across Ghana and international shipping worldwide.`
        );
      }

      if (/\bconsole\.log\s*\(/.test(text)) {
        add(
          'code-quality',
          `Debug \`console.log()\` statement found in \`${file}\`.`,
          `Remove \`console.log()\` from \`${file}\` (use \`console.error\` or \`console.warn\` only for server-side diagnostics).`
        );
      }

      if (/(?::\s*any\b|\bas\s+any\b)/.test(text)) {
        add(
          'code-quality',
          `Unsafe TypeScript \`any\` type annotation or cast found in \`${file}\`.`,
          `Replace \`any\` in \`${file}\` with explicit TypeScript types, \`unknown\` plus narrowing guards, or a dedicated interface.`
        );
      }

      if (/@ts-ignore\b|@ts-nocheck\b/.test(text)) {
        add(
          'code-quality',
          `TypeScript suppression directive (\`@ts-ignore\` / \`@ts-nocheck\`) found in \`${file}\`.`,
          `Remove \`@ts-ignore\` / \`@ts-nocheck\` in \`${file}\` and fix the underlying TypeScript type mismatch.`
        );
      }

      if (/^\s*debugger\s*;?\s*$/m.test(text)) {
        add(
          'code-quality',
          `Leftover \`debugger\` statement found in \`${file}\`.`,
          `Remove the \`debugger\` statement from \`${file}\`.`
        );
      }

      if (/\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(text)) {
        add(
          'code-quality',
          `Silent empty \`catch {}\` block found in \`${file}\`.`,
          `Handle or log the caught error in \`${file}\`, or add a brief inline comment inside the \`catch\` block explaining why ignoring it is safe.`
        );
      }
    }
  }

  return { ok: findings.length === 0, findings };
}

export { REQUIRED_CHECKS };
