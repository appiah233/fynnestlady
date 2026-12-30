import test from 'node:test';
import assert from 'node:assert/strict';
import {
  architectureViolations,
  branchForIssue,
  canMergeDev,
  canMergeMain,
  independentReleaseApproval,
  latestProductionGate,
  isTrustedProductionRun,
  releasePreparation,
  releaseSourceIssue,
  releaseDescription,
  canMergeOldPr,
  designAndQualityAudit,
  latestReviewStates,
  nextRetry,
  platformSafetyViolations,
  REQUIRED_CHECKS,
  requiredReviews,
  validateEvidence,
} from '../scripts/bot-core.mjs';

const HEAD = 'a'.repeat(40);
const ROLES = ['ArchitectAgent', 'SecurityAgent', 'TestingAgent'];

function passingEvidence() {
  return {
    headSha: HEAD,
    issue: 42,
    roles: Object.fromEntries(ROLES.map((role) => [role, { status: 'pass', headSha: HEAD }])),
    checks: Object.fromEntries(REQUIRED_CHECKS.map((check) => [check, 'success'])),
    rollback: 'Revert the squash commit on dev.',
    tests: ['node --test tests/*.test.mjs'],
    architecture: { status: 'pass', headSha: HEAD },
  };
}

function mergeInput() {
  return {
    pr: {
      number: 9,
      base: { ref: 'dev' },
      head: { sha: HEAD },
      draft: false,
      state: 'open',
      mergeable: true,
      mergeable_state: 'clean',
      issue: 42,
    },
    checks: Object.fromEntries(REQUIRED_CHECKS.map((check) => [check, 'success'])),
    evidence: passingEvidence(),
    requiredReviews: ROLES,
    killSwitch: false,
  };
}

test('normal work branches are tied to an issue and do not escape the naming scheme', () => {
  const branch = branchForIssue(42, 'Accessible Product Shell!', 'feature');
  assert.match(branch, /^feature\/42-[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.doesNotMatch(branch, /[!\s]/);
});

test('architecture policy flags unapproved production dependencies', () => {
  for (const source of [
    'import { S3Client } from "@aws-sdk/client-s3"',
    'import { PrismaClient } from "@prisma/client"',
    'import NextAuth from "next-auth"',
  ]) {
    assert.notEqual(architectureViolations(['src/server/integration.ts'], [source]).length, 0, source);
  }
  assert.notEqual(
    architectureViolations(['infra/deployment.yml'], ['hosting: EC2\nstorage: S3']).length,
    0,
    'infrastructure YAML must not bypass the architecture gate',
  );
  assert.deepEqual(
    architectureViolations(['public/brand/logo.jpeg'], ['binary bytes containing EC2 and S3']),
    [],
    'binary brand assets must not be decoded as architecture text',
  );
});

test('frontend changes require independent design and testing review', () => {
  const roles = requiredReviews(['src/app/page.tsx', 'src/components/product-card.tsx']);
  assert.ok(roles.includes('DesignAgent'));
  assert.ok(roles.includes('TestingAgent'));
});

test('database changes require database, security, and testing review', () => {
  const roles = requiredReviews(['supabase/migrations/20261026000000_products.sql']);
  for (const role of ['DatabaseAgent', 'SecurityAgent', 'TestingAgent']) {
    assert.ok(roles.includes(role), `${role} must review migrations`);
  }
});

test('evidence is bound to the exact head and independent reviewer decisions', () => {
  const good = passingEvidence();
  assert.equal(validateEvidence(good, ROLES).ok, true);

  const stale = passingEvidence();
  stale.roles.TestingAgent.headSha = 'b'.repeat(40);
  assert.equal(validateEvidence(stale, ROLES).ok, false);

  const rejected = passingEvidence();
  rejected.roles.SecurityAgent.status = 'fail';
  assert.equal(validateEvidence(rejected, ROLES).ok, false);

  const missing = passingEvidence();
  delete missing.roles.TestingAgent;
  assert.equal(validateEvidence(missing, ROLES).ok, false);

  const noRollback = passingEvidence();
  noRollback.rollback = '';
  assert.equal(validateEvidence(noRollback, ROLES).ok, false);

  const noTests = passingEvidence();
  noTests.tests = [];
  assert.equal(validateEvidence(noTests, ROLES).ok, false);

  const staleArchitecture = passingEvidence();
  staleArchitecture.architecture.headSha = 'b'.repeat(40);
  assert.equal(validateEvidence(staleArchitecture, ROLES).ok, false);
});

test('merge controller fails closed for main, failed checks, missing evidence, and kill switch', () => {
  const valid = mergeInput();
  assert.equal(canMergeDev(valid).ok, true);

  const main = mergeInput();
  main.pr.base.ref = 'main';
  assert.equal(canMergeDev(main).ok, false);

  const failed = mergeInput();
  failed.checks['quality-gate'] = 'failure';
  assert.equal(canMergeDev(failed).ok, false);

  const unreported = mergeInput();
  delete unreported.checks['security-gate'];
  assert.equal(canMergeDev(unreported).ok, false);

  const stale = mergeInput();
  stale.pr.head.sha = 'b'.repeat(40);
  assert.equal(canMergeDev(stale).ok, false);

  const unresolved = mergeInput();
  unresolved.pr.requested_reviewers = [{ login: 'reviewer' }];
  assert.equal(canMergeDev(unresolved).ok, false);

  const draft = mergeInput();
  draft.pr.draft = true;
  assert.equal(canMergeDev(draft).ok, false);

  const unmergeable = mergeInput();
  unmergeable.pr.mergeable_state = 'dirty';
  assert.equal(canMergeDev(unmergeable).ok, false);

  const missing = mergeInput();
  missing.evidence = null;
  assert.equal(canMergeDev(missing).ok, false);

  const disabled = mergeInput();
  disabled.killSwitch = true;
  assert.equal(canMergeDev(disabled).ok, false);
});

test('dev merge ignores the advisory unstable state only if every explicit gate passes', () => {
  function unstable() {
    const input = mergeInput();
    input.pr.mergeable_state = 'unstable';
    return input;
  }
  for (const status of ['in_progress', 'failure']) {
    const input = unstable();
    input.checks.merge = status;
    assert.deepEqual(canMergeDev(input), { ok: true, reasons: [] });
  }

  for (const check of REQUIRED_CHECKS) {
    for (const status of [undefined, 'in_progress', 'failure']) {
      const input = unstable();
      input.checks[check] = status;
      assert.ok(canMergeDev(input).reasons.includes(`${check} is not successful`));
    }
  }
  for (const value of [false, null, undefined]) {
    const input = unstable();
    input.pr.mergeable = value;
    assert.equal(canMergeDev(input).ok, false);
  }
  for (const state of ['behind', 'blocked', 'dirty', 'unknown', undefined]) {
    const input = unstable();
    input.pr.mergeable_state = state;
    assert.equal(canMergeDev(input).ok, false);
  }

  const blockedCases = [
    (input) => { input.pr.base.ref = 'main'; },
    (input) => { input.pr.draft = true; },
    (input) => { input.pr.state = undefined; },
    (input) => { input.pr.head.sha = 'b'.repeat(40); },
    (input) => { input.pr.requested_reviewers = [{ login: 'reviewer' }]; },
    (input) => { input.pr.reviews = [{ state: 'CHANGES_REQUESTED' }]; },
    (input) => { input.killSwitch = true; },
  ];
  for (const block of blockedCases) {
    const input = unstable();
    block(input);
    assert.equal(canMergeDev(input).ok, false);
  }
});

test('retry controller caps attempts and rejects a repeated unsuccessful fix', () => {
  assert.equal(nextRetry([], 'fix-A').allowed, true);
  assert.equal(nextRetry([{ signature: 'fix-A' }], 'fix-A').allowed, false);
  assert.equal(nextRetry([
    { signature: 'fix-A' },
    { signature: 'fix-B' },
    { signature: 'fix-C' },
  ], 'fix-D').allowed, false);
});

test('platform safety guard blocks destructive SQL, Supabase Auth, client secret leaks, unsafe XSS, and RULES.md tampering', () => {
  assert.notEqual(
    platformSafetyViolations(
      ['supabase/migrations/20261028000000_bad.sql'],
      ['DROP TABLE public.products;']
    ).length,
    0,
    'destructive DROP TABLE in migrations must be blocked'
  );
  assert.notEqual(
    platformSafetyViolations(
      ['supabase/migrations/20261028000000_bad_rls.sql'],
      ['ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;']
    ).length,
    0,
    'disabling RLS in migrations must be blocked'
  );
  assert.notEqual(
    platformSafetyViolations(
      ['src/components/login.tsx'],
      ['"use client";\nsupabase.auth.signInWithPassword({ email, password });']
    ).length,
    0,
    'Supabase Auth usage must be blocked under Clerk-only policy'
  );
  assert.notEqual(
    platformSafetyViolations(
      ['src/components/bad-client.tsx'],
      ['"use client";\nconst key = process.env.CLERK_SECRET_KEY;']
    ).length,
    0,
    'client reference to server secret must be blocked'
  );
  assert.notEqual(
    platformSafetyViolations(
      ['src/components/xss.tsx'],
      ['export const X = () => <div dangerouslySetInnerHTML={{ __html: raw }} />;']
    ).length,
    0,
    'dangerouslySetInnerHTML must be blocked'
  );
  assert.notEqual(
    platformSafetyViolations(['.env.production'], ['KEY=val']).length,
    0,
    'tracked .env files must be blocked'
  );
  assert.notEqual(
    platformSafetyViolations(['RULES.md'], ['# Weakened rules without owner']).length,
    0,
    'RULES.md tampering must be blocked'
  );
  const blockedReview = mergeInput();
  blockedReview.pr.reviews = [{ state: 'CHANGES_REQUESTED' }];
  assert.equal(canMergeDev(blockedReview).ok, false);
});

test('latest review per reviewer decides merge: a bot change request blocks, a later approval clears it', () => {
  const bot = { login: 'fynnestlady-engineering-bot[bot]' };
  const blocked = latestReviewStates([
    { user: bot, state: 'APPROVED', submitted_at: '2026-10-27T10:00:00Z' },
    { user: bot, state: 'CHANGES_REQUESTED', submitted_at: '2026-10-27T11:00:00Z' },
    { user: bot, state: 'COMMENTED', submitted_at: '2026-10-27T12:00:00Z' },
  ]);
  assert.deepEqual(blocked, [{ login: bot.login, state: 'CHANGES_REQUESTED' }]);
  const blockedMerge = mergeInput();
  blockedMerge.pr.reviews = blocked;
  assert.equal(canMergeDev(blockedMerge).ok, false);

  const cleared = latestReviewStates([
    { user: bot, state: 'CHANGES_REQUESTED', submitted_at: '2026-10-27T11:00:00Z' },
    { user: bot, state: 'APPROVED', submitted_at: '2026-10-27T13:00:00Z' },
  ]);
  const clearedMerge = mergeInput();
  clearedMerge.pr.reviews = cleared;
  assert.equal(canMergeDev(clearedMerge).ok, true);
});

test('canMergeOldPr safely allows merge only if it does not harm current application status', () => {
  const validPr = {
    number: 7,
    base: { ref: 'dev' },
    head: { sha: HEAD },
    draft: false,
    state: 'open',
    mergeable: true,
    mergeable_state: 'clean',
  };

  // Safe clean PR
  const safeResult = canMergeOldPr({
    pr: validPr,
    files: [{ filename: 'docs/guide.md', status: 'modified', patch: 'Safe documentation update' }],
    fileContents: ['Safe documentation update'],
    checks: mergeInput().checks,
    evidence: passingEvidence(),
    requiredReviews: ROLES,
  });
  assert.equal(safeResult.ok, true);
  assert.equal(canMergeOldPr({ pr: validPr }).ok, false, 'missing checks and evidence must block');

  // Blocked if PR has merge conflicts with current dev
  const conflictPr = { ...validPr, mergeable: false, mergeable_state: 'dirty' };
  assert.equal(canMergeOldPr({ pr: conflictPr }).ok, false);

  // Blocked if PR deletes critical application files (e.g. src/app/page.tsx or package.json)
  const deletingPr = canMergeOldPr({
    pr: validPr,
    files: [{ filename: 'src/app/page.tsx', status: 'removed' }],
  });
  assert.equal(deletingPr.ok, false);
  assert.match(deletingPr.reasons.join(' '), /deletes critical application files/);

  // Blocked if PR introduces platform safety violations (e.g. destructive SQL or Supabase Auth)
  const unsafePr = canMergeOldPr({
    pr: validPr,
    files: [{ filename: 'supabase/migrations/bad.sql', status: 'added' }],
    fileContents: ['DROP TABLE public.products;'],
  });
  assert.equal(unsafePr.ok, false);
  assert.match(unsafePr.reasons.join(' '), /Destructive SQL/);

  // Blocked if PR has standing CHANGES_REQUESTED review
  const requestedChangesPr = {
    ...validPr,
    reviews: [{ state: 'CHANGES_REQUESTED' }],
  };
  assert.equal(canMergeOldPr({ pr: requestedChangesPr }).ok, false);
});

test('canMergeMain requires enabled production, same repo, exact trusted gate and independent approval', () => {
  const repository = 'appiah233/fynnestlady';
  const checks = Object.fromEntries([...REQUIRED_CHECKS, 'Bot final review', 'production-gate'].map(c => [c, 'success']));
  const releasePr = {
    number: 80, base: { ref: 'main', repo: { full_name: repository } },
    head: { ref: 'dev', sha: HEAD, repo: { full_name: repository } },
    draft: false, state: 'open', mergeable: true, mergeable_state: 'clean', reviews: [],
  };
  const valid = { pr: releasePr, checks, repository, productionEnabled: true, independentApproval: true, productionGateVerified: true };
  assert.equal(canMergeMain(valid).ok, true);
  for (const overrides of [
    { productionEnabled: false }, { killSwitch: true }, { independentApproval: false },
    { productionGateVerified: false }, { repository: 'other/repo' },
    { checks: { ...checks, 'Bot final review': 'failure' } },
    { pr: { ...releasePr, head: { ...releasePr.head, ref: 'feature/99-direct' } } },
    { pr: { ...releasePr, requested_reviewers: [{ login: 'owner' }] } },
    { pr: { ...releasePr, requested_teams: [{ slug: 'team' }] } },
    { pr: { ...releasePr, mergeable_state: 'dirty' } },
    { pr: { ...releasePr, reviews: [{ state: 'CHANGES_REQUESTED' }] } },
    { checks: { ...checks, CodeQL: 'failure' } },
  ]) assert.equal(canMergeMain({ ...valid, ...overrides }).ok, false, JSON.stringify(overrides));
  for (const status of [undefined, 'skipped', 'neutral', 'cancelled', 'failure', 'queued']) {
    assert.equal(canMergeMain({ ...valid, checks: { ...checks, 'production-gate': status } }).ok, false, String(status));
  }
  const devBlockedInput = mergeInput();
  devBlockedInput.checks = { ...devBlockedInput.checks, 'Vercel – fynnestlady': 'failure' };
  assert.equal(canMergeDev(devBlockedInput).ok, false);
});

test('release preparation is read-only on dry-run or disabled promotion, and rejects stale prepared heads', () => {
  const params = { productionEnabled: true, dryRun: false, devSha: HEAD, preparedSha: HEAD,
    mainSha: 'b'.repeat(40), devTree: 'c'.repeat(40), mainTree: 'd'.repeat(40) };
  assert.equal(releasePreparation(params).action, 'prepare');
  assert.equal(releasePreparation({ ...params, dryRun: true }).action, 'read-only');
  assert.equal(releasePreparation({ ...params, productionEnabled: false }).action, 'read-only');
  assert.equal(releasePreparation({ ...params, preparedSha: undefined }).action, 'blocked');
  assert.equal(releasePreparation({ ...params, preparedSha: 'b'.repeat(40) }).action, 'blocked');
  assert.equal(releasePreparation({ ...params, devTree: params.mainTree }).action, 'none');
  assert.equal(releasePreparation({ ...params, mainTree: null }).action, 'blocked');
});

test('release issue reference comes from the exact merged dev PR and includes required headings', () => {
  const repository = 'appiah233/fynnestlady';
  const merged = { number: 131, merge_commit_sha: HEAD, merged_at: '2026-12-30T17:00:00Z',
    base: { ref: 'dev', repo: { full_name: repository } }, body: 'Closes #130' };
  assert.deepEqual(releaseSourceIssue([merged], { devSha: HEAD, repository }), { issue: 130, sourcePr: 131 });
  for (const invalid of [
    { ...merged, merge_commit_sha: 'b'.repeat(40) }, { ...merged, merged_at: null },
    { ...merged, body: 'No issue reference' }, { ...merged, base: { ref: 'main', repo: { full_name: repository } } },
  ]) assert.equal(releaseSourceIssue([invalid], { devSha: HEAD, repository }), null);
  assert.equal(releaseSourceIssue([merged, merged], { devSha: HEAD, repository }), null);
  const body = releaseDescription({ devSha: HEAD, mainSha: 'b'.repeat(40), issue: 130, sourcePr: 131 });
  assert.match(body, /^Refs #130/);
  for (const h of ['Problem', 'Business value', 'Scope', 'Non-goals', 'Security impact', 'Tests added', 'Rollback', 'Coordination entry']) {
    assert.ok(body.split('\n').includes(`# ${h}`));
  }
});

test('independent approval must be current, decisive, human and not the PR author', () => {
  const author = 'fynnestlady-engineering-bot[bot]';
  const options = { headSha: HEAD, author, botLogin: author };
  const good = { user: { login: 'owner', type: 'User' }, state: 'APPROVED', commit_id: HEAD, id: 1, submitted_at: '2026-12-30T17:00:00Z' };
  assert.equal(independentReleaseApproval([good], options), true);
  assert.equal(independentReleaseApproval([{ ...good, commit_id: 'b'.repeat(40) }], options), false);
  assert.equal(independentReleaseApproval([{ ...good, user: { login: author } }], options), false);
  assert.equal(independentReleaseApproval([{ ...good, user: { login: 'other[bot]', type: 'Bot' } }], options), false);
  const dismiss = { ...good, state: 'DISMISSED', id: 2, submitted_at: '2026-12-30T17:01:00Z' };
  assert.equal(independentReleaseApproval([good, dismiss], options), false);
  assert.equal(independentReleaseApproval([good, { ...dismiss, state: 'CHANGES_REQUESTED' }], options), false);
  assert.equal(independentReleaseApproval([good, { ...dismiss, state: 'COMMENTED' }], options), true);
});

test('production check must be the newest exact-head GitHub Actions job from the protected workflow', () => {
  const repository = 'appiah233/fynnestlady';
  const good = { id: 20, name: 'production-gate', app: { slug: 'github-actions' }, head_sha: HEAD,
    status: 'completed', conclusion: 'success', details_url: `https://github.com/${repository}/actions/runs/10/job/20`, pull_requests: [{ number: 80 }] };
  const selected = latestProductionGate([good], { repository, headSha: HEAD });
  assert.equal(selected.runId, 10);
  for (const state of ['skipped', 'cancelled', 'failure']) {
    assert.equal(latestProductionGate([good, { ...good, id: 21, conclusion: state }], { repository, headSha: HEAD }), null);
  }
  assert.equal(latestProductionGate([{ ...good, app: { slug: 'untrusted-app' } }], { repository, headSha: HEAD }), null);
  assert.equal(latestProductionGate([{ ...good, head_sha: 'b'.repeat(40) }], { repository, headSha: HEAD }), null);
  const pr = { number: 80, head: { sha: HEAD }, created_at: '2026-12-30T17:00:00Z' };
  const run = { id: 10, workflow_id: 100, path: '.github/workflows/production-gate.yml', event: 'pull_request',
    head_sha: HEAD, head_branch: 'dev', head_repository: { full_name: repository },
    created_at: '2026-12-30T17:00:02Z', run_attempt: 1, status: 'completed', conclusion: 'success', pull_requests: [{ number: 80 }] };
  const context = { ...selected, pr, repository, workflowId: 100 };
  assert.equal(isTrustedProductionRun(run, context), true);
  for (const override of [
    { workflow_id: 101 }, { path: '.github/workflows/other.yml' }, { event: 'push' }, { head_sha: 'b'.repeat(40) },
    { head_repository: { full_name: 'other/repo' } }, { created_at: '2026-12-30T16:59:59Z' }, { conclusion: 'skipped' },
  ]) assert.equal(isTrustedProductionRun({ ...run, ...override }, context), false);
  assert.equal(isTrustedProductionRun({ ...run, pull_requests: [{ number: 81 }] }, { ...context, check: { ...good, pull_requests: [] } }), false);
  assert.equal(isTrustedProductionRun({ ...run, pull_requests: [] }, { ...context, check: { ...good, pull_requests: [] } }), false);
  const unassociated = { ...run, pull_requests: [] };
  const fallback = { ...context, check: { ...good, pull_requests: [] },
    receipt: { repository, pullRequest: 80, headSha: HEAD, gateRunId: 10, gateRunAttempt: 1,
      evidenceRunId: 17, issue: 130, status: 'passed' } };
  assert.equal(isTrustedProductionRun(unassociated, fallback), true);
  for (const change of [{ pullRequest: 81 }, { headSha: 'b'.repeat(40) }, { gateRunId: 11 },
    { gateRunAttempt: 2 }, { repository: 'other/repo' }, { status: 'skipped' }, { evidenceRunId: 0 }]) {
    assert.equal(isTrustedProductionRun(unassociated, { ...fallback, receipt: { ...fallback.receipt, ...change } }), false);
  }
  assert.equal(isTrustedProductionRun({ ...unassociated, pull_requests: [{ number: 81 }] }, fallback), false);
  assert.equal(isTrustedProductionRun({ ...unassociated, conclusion: 'failure' }, fallback), false);
});

test('designAndQualityAudit verifies scope, design flow, and code quality with actionable fixes', () => {
  const clean = designAndQualityAudit({
    changedPaths: ['src/components/ui/badge.tsx'],
    changedTexts: ['export function Badge({ label }: { label: string }) { return <span>{label}</span>; }'],
    prBody: '# Scope\nUpdate the storefront Badge component styling and props.\n# Security impact\nNone.',
    baseRef: 'dev',
    headRef: 'feature/83-clean',
  });
  assert.equal(clean.ok, true);
  assert.equal(clean.findings.length, 0);

  const dirty = designAndQualityAudit({
    changedPaths: ['src/components/bad.tsx', 'src/app/api/secret/route.ts'],
    changedTexts: [
      'import { Sparkles } from "lucide-react";\nexport function Bad(x: any) {\n  console.log(x);\n  try { return x; } catch {}\n}\n',
      'export async function GET() { return Response.json({ ok: true }); }',
    ],
    prBody: '# Scope\nMinor copy update on homepage.\n# Security impact\nNone.',
    baseRef: 'main',
    headRef: 'feature/99-skip-dev',
  });
  assert.equal(dirty.ok, false);
  assert.ok(dirty.findings.some(f => f.category === 'design-flow' && /Sparkles/.test(f.issue)));
  assert.ok(dirty.findings.some(f => f.category === 'design-flow' && /targets `main` directly/.test(f.issue)));
  assert.ok(dirty.findings.some(f => f.category === 'scope' && /API routes/.test(f.issue)));
  assert.ok(dirty.findings.some(f => f.category === 'code-quality' && /console\.log/.test(f.issue)));
  assert.ok(dirty.findings.some(f => f.category === 'code-quality' && /any/.test(f.issue)));
  assert.ok(dirty.findings.some(f => f.category === 'code-quality' && /catch/.test(f.issue)));
  assert.ok(dirty.findings.every(f => typeof f.fix === 'string' && f.fix.length > 10));
});
