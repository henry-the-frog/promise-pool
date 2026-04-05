import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mapLimit, filterLimit, settleAll, waterfall, parallelLimit, timeout, retryAsync, deferred, delay } from './pool.js';

describe('mapLimit', () => {
  it('maps with concurrency', async () => {
    const result = await mapLimit([1, 2, 3, 4], 2, async (x) => x * 2);
    assert.deepStrictEqual(result, [2, 4, 6, 8]);
  });
  it('limits concurrency', async () => {
    let concurrent = 0, max = 0;
    await mapLimit([1, 2, 3, 4, 5], 2, async () => {
      concurrent++;
      max = Math.max(max, concurrent);
      await delay(10);
      concurrent--;
    });
    assert.ok(max <= 2);
  });
  it('preserves order', async () => {
    const result = await mapLimit([3, 1, 2], 1, async (x) => { await delay(x * 5); return x; });
    assert.deepStrictEqual(result, [3, 1, 2]);
  });
});

describe('filterLimit', () => {
  it('filters with concurrency', async () => {
    const result = await filterLimit([1, 2, 3, 4, 5], 2, async (x) => x % 2 === 0);
    assert.deepStrictEqual(result, [2, 4]);
  });
});

describe('settleAll', () => {
  it('settles all', async () => {
    const results = await settleAll([
      Promise.resolve(1),
      Promise.reject(new Error('fail')),
      Promise.resolve(3),
    ]);
    assert.equal(results[0].status, 'fulfilled');
    assert.equal(results[0].value, 1);
    assert.equal(results[1].status, 'rejected');
    assert.equal(results[2].value, 3);
  });
});

describe('waterfall', () => {
  it('chains functions', async () => {
    const result = await waterfall([
      async (x) => x + 1,
      async (x) => x * 2,
      async (x) => x + 10,
    ], 5);
    assert.equal(result, 22); // (5+1)*2+10
  });
});

describe('parallelLimit', () => {
  it('runs functions', async () => {
    const results = await parallelLimit([
      async () => 1,
      async () => 2,
      async () => 3,
    ], 2);
    assert.deepStrictEqual(results, [1, 2, 3]);
  });
});

describe('timeout', () => {
  it('resolves within timeout', async () => {
    const result = await timeout(Promise.resolve(42), 1000);
    assert.equal(result, 42);
  });
  it('rejects on timeout', async () => {
    await assert.rejects(() => timeout(new Promise(() => {}), 10), /Timeout/);
  });
});

describe('retryAsync', () => {
  it('succeeds after retries', async () => {
    let n = 0;
    const result = await retryAsync(async () => { if (n++ < 2) throw new Error('fail'); return 'ok'; }, 3, 1);
    assert.equal(result, 'ok');
  });
  it('fails after max', async () => {
    await assert.rejects(() => retryAsync(async () => { throw new Error('fail'); }, 2, 1));
  });
});

describe('deferred', () => {
  it('creates deferred', async () => {
    const d = deferred();
    setTimeout(() => d.resolve(42), 5);
    assert.equal(await d.promise, 42);
  });
});

describe('delay', () => {
  it('delays and resolves', async () => {
    const result = await delay(5, 'hello');
    assert.equal(result, 'hello');
  });
});
