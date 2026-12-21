import assert from 'node:assert/strict';
import test from 'node:test';
import { GET, dynamic } from '../src/app/api/health/route.ts';

test('release health endpoint reports liveness without identifiers, caching, or external dependencies', async () => {
  const response = GET();
  assert.equal(dynamic, 'force-dynamic');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { status: 'ok' });
});
