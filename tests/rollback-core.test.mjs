import test from 'node:test';
import assert from 'node:assert/strict';
import { deploymentHostname, executeRollback, requireVerifiedPrior, selectRollbackCandidate, verifyAliasTarget, verifyDeploymentRecord, verifyMigrationCompatibility } from '../scripts/rollback-core.mjs';

const canonicalHost = 'shop.example.com';
const project = 'prj_Example';
const currentSha = 'a'.repeat(40);
const previousSha = 'b'.repeat(40);
const ready = (uid, url, createdAt, githubCommitSha, target = 'production') =>
  ({ uid, url, createdAt, target, readyState: 'READY', meta: { githubCommitSha } });

const earlier = ready('dpl_Previous', 'previous.example.net', 200, previousSha);
const failed = ready('dpl_Failed', 'failed.example.net', 300, currentSha);
const newer = ready('dpl_Redeployed', 'newer.example.net', 400, currentSha);
const context = { url: 'https://failed.example.net', sha: currentSha };

test('rollback uses the exact failed and attested deployments despite unrelated builds', () => {
  const preview = ready('dpl_Preview', 'preview.example.net', 250, previousSha, 'preview');
  const older = ready('dpl_Older', 'older.example.net', 100, previousSha);
  assert.deepEqual(selectRollbackCandidate([failed, newer, preview], [older, earlier], context, canonicalHost, older.uid),
    { failedId: failed.uid, previousId: older.uid, previousSha });
  assert.throws(() => selectRollbackCandidate([newer], [earlier], context, canonicalHost, earlier.uid), /does not identify/);
  assert.throws(() => selectRollbackCandidate([failed], [earlier], context, canonicalHost, older.uid), /not a verified/);
  assert.throws(() => selectRollbackCandidate([failed], [preview], context, canonicalHost, preview.uid), /not a verified/);
});

test('automatic mode declines even a plausible previous deployment; manual mode requires confirmation', () => {
  const assertedPrior = { previousId: earlier.uid, confirmed: true };
  assert.throws(() => requireVerifiedPrior({ workflowEvent: 'workflow_run', ...assertedPrior }), /no trusted immediately previous live deployment record/);
  assert.throws(() => requireVerifiedPrior({ workflowEvent: 'workflow_dispatch', workflowRef: 'refs/heads/main', previousId: earlier.uid, confirmed: false }), /requires/);
  assert.throws(() => requireVerifiedPrior({ workflowEvent: 'workflow_dispatch', workflowRef: 'refs/heads/main', previousId: 'latest', confirmed: true }), /requires/);
  assert.throws(() => requireVerifiedPrior({ workflowEvent: 'workflow_dispatch', workflowRef: 'refs/heads/dev', ...assertedPrior }), /trusted main/);
  assert.equal(requireVerifiedPrior({ workflowEvent: 'workflow_dispatch', workflowRef: 'refs/heads/main', ...assertedPrior }), earlier.uid);
});

test('mutable, absent, or inconsistent failure identity cannot select a target', () => {
  for (const url of [undefined, 'http://failed.example.net', 'https://shop.example.com', 'https://failed.example.net/path']) {
    assert.throws(() => selectRollbackCandidate([failed], [earlier], { ...context, url }, canonicalHost, earlier.uid), /immutable HTTPS/);
  }
  assert.equal(deploymentHostname('https://user:secret@shop.example.com'), null);
  assert.throws(() => selectRollbackCandidate([failed], [earlier], { ...context, sha: previousSha }, canonicalHost, earlier.uid), /do not match/);
  assert.throws(() => selectRollbackCandidate([failed], [failed], context, canonicalHost, failed.uid), /must differ/);
});

test('canonical alias must still point to the exact failed project deployment, then to the previous deployment', () => {
  const alias = { alias: canonicalHost, projectId: project, deploymentId: failed.uid };
  assert.doesNotThrow(() => verifyAliasTarget(alias, canonicalHost, project, failed.uid));
  for (const modified of [
    { deploymentId: newer.uid }, { projectId: 'prj_Other' }, { alias: 'different.example.net' },
    { redirect: 'different.example.net' }, { redirectStatusCode: 308 }, { deletedAt: 500 },
  ]) assert.throws(() => verifyAliasTarget({ ...alias, ...modified }, canonicalHost, project, failed.uid), /expected deployment/);
  assert.throws(() => verifyAliasTarget(alias, canonicalHost, project, earlier.uid), /expected deployment/);
  assert.doesNotThrow(() => verifyAliasTarget({ ...alias, deploymentId: earlier.uid }, canonicalHost, project, earlier.uid));
});

test('rollback refuses incomplete, non-forward and migration-changing comparisons', () => {
  assert.doesNotThrow(() => verifyMigrationCompatibility({ status: 'ahead', files: [{ filename: 'src/page.tsx' }] }));
  assert.doesNotThrow(() => verifyMigrationCompatibility({ status: 'identical', files: [] }));
  for (const comparison of [
    {}, { status: 'diverged', files: [] }, { status: 'ahead' },
    { status: 'ahead', files: [{}] }, { status: 'ahead', files: [{ filename: 'docs/new.md', status: 'renamed' }] },
    { status: 'ahead', files: Array.from({ length: 300 }, () => ({ filename: 'src/app.ts' })) },
  ]) assert.throws(() => verifyMigrationCompatibility(comparison), /full forward/);
  for (const file of [
    { filename: 'supabase/migrations/new.sql' },
    { filename: 'docs/old.sql', previous_filename: 'supabase/migrations/old.sql' },
  ]) assert.throws(() => verifyMigrationCompatibility({ status: 'ahead', files: [file] }), /migrations changed/);
});

test('controller never invokes rollback after traffic has moved and checks the restored alias after health', async () => {
  let target = newer.uid;
  let keepWrongAlias = false;
  const effects = [];
  const inputs = {
    canonicalHost, projectId: project, failedId: failed.uid, previousId: earlier.uid,
    canonicalAlias() {
      effects.push(`alias:${target}`);
      return { alias: canonicalHost, projectId: project, deploymentId: target };
    },
    rollbackTo(id) {
      effects.push(`rollback:${id}`);
      if (!keepWrongAlias) target = id;
    },
    verifyHealth() {
      effects.push('health');
      return 200;
    },
  };

  await assert.rejects(executeRollback(inputs), /expected deployment/);
  assert.deepEqual(effects.splice(0), ['alias:dpl_Redeployed']);
  target = failed.uid;
  assert.equal(await executeRollback(inputs), 200);
  assert.deepEqual(effects.splice(0), ['alias:dpl_Failed', 'rollback:dpl_Previous', 'health', 'alias:dpl_Previous']);

  target = failed.uid;
  keepWrongAlias = true;
  await assert.rejects(executeRollback(inputs), /expected deployment/);
  assert.deepEqual(effects, ['alias:dpl_Failed', 'rollback:dpl_Previous', 'health', 'alias:dpl_Failed']);
});

test('a smoke artifact cannot override the GitHub status or deployment identity', () => {
  const record = { id: 21, environment: 'Production', sha: currentSha };
  const status = { id: 88, environment: 'Production', state: 'success', environment_url: context.url };
  const captured = { id: '21', statusId: '88', environment: record.environment, sha: currentSha, url: context.url };
  const verified = { id: '21', url: context.url, sha: currentSha, environment: 'Production' };
  assert.deepEqual(verifyDeploymentRecord(record, status, { id: '21', captured }), verified);
  assert.deepEqual(verifyDeploymentRecord(record, status, { id: '21' }), verified);
  for (const mismatch of [
    { id: '19' }, { statusId: '87' }, { environment: 'Preview' },
    { sha: previousSha }, { url: 'https://different.example.net' },
  ]) assert.throws(() => verifyDeploymentRecord(record, status, { id: '21', captured: { ...captured, ...mismatch } }), /artifact does not match/);
  assert.throws(() => verifyDeploymentRecord(record, { ...status, state: 'error' }, { id: '21' }), /does not confirm/);
  assert.throws(() => verifyDeploymentRecord({ ...record, environment: 'Preview' }, status, { id: '21' }), /does not confirm/);
});
