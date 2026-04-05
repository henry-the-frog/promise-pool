// pool.js — Promise Pool

export async function mapLimit(items, concurrency, fn) {
  const results = new Array(items.length);
  let index = 0;
  
  const worker = async () => {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i], i);
    }
  };
  
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

export async function filterLimit(items, concurrency, fn) {
  const results = await mapLimit(items, concurrency, async (item, i) => ({ item, keep: await fn(item, i) }));
  return results.filter(r => r.keep).map(r => r.item);
}

export async function settleAll(promises) {
  return Promise.all(promises.map(p => 
    Promise.resolve(p).then(
      value => ({ status: 'fulfilled', value }),
      reason => ({ status: 'rejected', reason })
    )
  ));
}

export async function waterfall(fns, initial) {
  let result = initial;
  for (const fn of fns) result = await fn(result);
  return result;
}

export async function parallelLimit(fns, concurrency) {
  return mapLimit(fns, concurrency, fn => fn());
}

export function timeout(promise, ms, message = 'Timeout') {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

export async function retryAsync(fn, maxRetries = 3, delay = 100) {
  for (let i = 0; i <= maxRetries; i++) {
    try { return await fn(i); }
    catch (e) {
      if (i >= maxRetries) throw e;
      await new Promise(r => setTimeout(r, delay * (i + 1)));
    }
  }
}

export function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

export async function delay(ms, value) {
  return new Promise(resolve => setTimeout(() => resolve(value), ms));
}
