import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = resolve(import.meta.dirname, '..');
const HEAD = 'c'.repeat(40);
const ROLES = ['ArchitectAgent', 'ProductAgent', 'SecurityAgent', 'DesignAgent', 'TestingAgent'];

function removeFixture(directory) {
  const absolute = resolve(directory);
  assert.equal(dirname(absolute).toLowerCase(), resolve(tmpdir()).toLowerCase());
  assert.match(basename(absolute), /^fynnestlady-review-fixture-/);
  rmSync(absolute, { recursive: true, force: true });
}

function assemble(reviewDir, outputPath, source = {}) {
  return spawnSync(process.execPath, ['scripts/bot-evidence.mjs', 'assemble'], {
    cwd: root,
    encoding: 'utf8',
    env: {
      ...process.env,
      // The trusted quality controller exports BOT_PR_NUMBER for the outer
      // candidate. Isolate the evidence fixture from that real PR identity.
      BOT_PR_NUMBER: '',
      BOT_EVIDENCE_REPOSITORY: '',
      BOT_EVIDENCE_RUN_ID: '',
      BOT_BASE_REF: '',
      BOT_CHANGED_FILES: JSON.stringify(['src/app/page.tsx']),
      BOT_HEAD_SHA: HEAD,
      BOT_ISSUE_NUMBER: '42',
      BOT_REVIEW_DIR: reviewDir,
      BOT_EVIDENCE_PATH: outputPath,
      BOT_ROLLBACK: 'Revert the squash commit.',
      BOT_TEST_EVIDENCE: JSON.stringify([{ name: 'quality-gate', sha: HEAD }]),
      ...source,
    },
  });
}

test('assembler requires every applicable independent verdict before publishing evidence', () => {
  const directory = mkdtempSync(join(tmpdir(), 'fynnestlady-review-fixture-'));
  try {
    for (const role of ROLES) {
      writeFileSync(join(directory, `${role}.json`), JSON.stringify({
        status: 'pass',
        headSha: HEAD,
        findings: [],
        evidence: ['src/app/page.tsx'],
      }));
    }
    const outputPath = join(directory, 'evidence.json');
    const passed = assemble(directory, outputPath);
    assert.equal(passed.status, 0, passed.stderr);
    const manifest = JSON.parse(readFileSync(outputPath, 'utf8'));
    assert.equal(manifest.headSha, HEAD);
    for (const role of ROLES) assert.equal(manifest.roles[role].headSha, HEAD);
    const boundPath = join(directory, 'bound.json');
    const bound = assemble(directory, boundPath, {
      BOT_PR_NUMBER: '80', BOT_EVIDENCE_REPOSITORY: 'appiah233/fynnestlady',
      BOT_EVIDENCE_RUN_ID: '123', BOT_BASE_REF: 'main',
    });
    assert.equal(bound.status, 0, bound.stderr);
    assert.deepEqual(JSON.parse(readFileSync(boundPath, 'utf8')).source,
      { pullRequest: 80, repository: 'appiah233/fynnestlady', runId: 123, baseRef: 'main' });
    assert.notEqual(assemble(directory, join(directory, 'incomplete.json'), { BOT_PR_NUMBER: '80' }).status, 0);

    writeFileSync(join(directory, 'TestingAgent.json'), JSON.stringify({
      status: 'fail',
      headSha: HEAD,
      findings: ['Regression remains'],
      evidence: ['src/app/page.tsx'],
    }));
    const rejected = assemble(directory, join(directory, 'rejected.json'));
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /TestingAgent blocked/);

    writeFileSync(join(directory, 'TestingAgent.json'), JSON.stringify({
      status: 'pass',
      headSha: 'd'.repeat(40),
      findings: [],
      evidence: ['src/app/page.tsx'],
    }));
    const stale = assemble(directory, join(directory, 'stale.json'));
    assert.notEqual(stale.status, 0);
    assert.match(stale.stderr, /Invalid TestingAgent review/);

    rmSync(join(directory, 'DesignAgent.json'));
    const missing = assemble(directory, join(directory, 'missing.json'));
    assert.notEqual(missing.status, 0);
  } finally {
    removeFixture(directory);
  }
});
