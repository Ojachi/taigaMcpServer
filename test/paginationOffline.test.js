import assert from 'node:assert/strict';
import test from 'node:test';

import { fetchAllPaginated } from '../src/pagination.js';

test('collects Taiga array pages without following a server-supplied URL', async () => {
  const calls = [];
  const result = await fetchAllPaginated(async params => {
    calls.push(params);
    return params.page === 1
      ? { data: [11, 12], headers: { 'X-Pagination-Next': 'https://example.invalid/?page=2' } }
      : { data: [13], headers: { 'x-pagination-next': '' } };
  }, { project: 4 });
  assert.deepEqual(result, [11, 12, 13]);
  assert.deepEqual(calls, [{ project: 4, page: 1 }, { project: 4, page: 2 }]);
});

test('uses Taiga count and page size when only those headers identify another page', async () => {
  const result = await fetchAllPaginated(async ({ page }) => ({
    data: [page],
    headers: { 'x-paginated': 'true', 'x-paginated-by': '1', 'x-pagination-count': '2' },
  }));
  assert.deepEqual(result, [1, 2]);
});

test('rejects a later-page fetch failure instead of returning partial results', async () => {
  let calls = 0;
  await assert.rejects(fetchAllPaginated(async () => {
    if (++calls === 1) return { data: { results: [11], next: '/?page=2' } };
    throw new Error('fixture failure');
  }), /Pagination failed at page 2/);
  assert.equal(calls, 2);
});

test('rejects an empty page that advertises a continuation', async () => {
  await assert.rejects(fetchAllPaginated(async () => ({
    data: [], headers: { 'x-pagination-next': '2' },
  })), /Empty page.*more results/);
});

test('rejects an incomplete result at the page limit without requesting more pages', async () => {
  let calls = 0;
  await assert.rejects(fetchAllPaginated(async () => {
    calls += 1;
    return { data: { results: [11], next: '/?page=2' } };
  }, {}, 1), /maximum page limit/);
  assert.equal(calls, 1);
});

test('preserves successful raw, wrapped and results-envelope responses', async () => {
  for (const response of [[11], { data: [11] }, { data: { results: [11], next: null } }]) {
    const calls = [];
    assert.deepEqual(await fetchAllPaginated(async params => {
      calls.push(params);
      return response;
    }), [11]);
    assert.deepEqual(calls, [{ page: 1 }]);
  }
});
