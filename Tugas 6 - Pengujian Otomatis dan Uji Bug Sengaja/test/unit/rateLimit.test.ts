import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter } from '../../src/middleware/rateLimit.ts';

test('pembatas: tertahan setelah batas, lepas lagi setelah jendela berakhir', () => {
  const limiter = createLimiter({ limit: 3, windowMs: 60_000 });
  const t0 = 1_000_000;
  for (let i = 0; i < 2; i++) limiter.hit('k', t0);
  assert.equal(limiter.retryAfter('k', t0), 0);
  limiter.hit('k', t0);
  assert.equal(limiter.retryAfter('k', t0), 60);
  assert.equal(limiter.retryAfter('k', t0 + 30_000), 30);
  assert.equal(limiter.retryAfter('k', t0 + 60_000), 0);
});

test('pembatas: kunci berbeda dihitung terpisah, reset menghapus hitungan', () => {
  const limiter = createLimiter({ limit: 1, windowMs: 60_000 });
  limiter.hit('a');
  assert.ok(limiter.retryAfter('a') > 0);
  assert.equal(limiter.retryAfter('b'), 0);
  limiter.reset('a');
  assert.equal(limiter.retryAfter('a'), 0);
});
