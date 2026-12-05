/**
 * Pagination utilities for Taiga API
 * Separated to avoid circular dependencies
 */

function getHeader(headers, name) {
  if (typeof headers?.get === 'function') return headers.get(name);
  const key = Object.keys(headers ?? {}).find(key => key.toLowerCase() === name);
  return key === undefined ? undefined : headers[key];
}

function hasContinuation(value) {
  return !['', 'false', 'null', 'none'].includes(String(value ?? '').trim().toLowerCase());
}

function readPage(response, page) {
  const data = response?.data ?? response;
  if (Array.isArray(data?.results)) {
    return { items: data.results, hasMore: hasContinuation(data.next) };
  }
  if (!Array.isArray(data)) throw new Error('Unexpected pagination response');

  const header = name => getHeader(response?.headers, name);
  const count = Number(header('x-pagination-count') ?? NaN);
  const pageSize = Number(header('x-paginated-by') ?? NaN);
  const declaredPage = Number(header('x-pagination-current') ?? page);
  const countShowsMore = String(header('x-paginated')).trim().toLowerCase() === 'true'
    && Number.isSafeInteger(count) && Number.isSafeInteger(pageSize) && pageSize > 0
    && Number.isSafeInteger(declaredPage) && declaredPage > 0 && declaredPage * pageSize < count;
  return { items: data, hasMore: hasContinuation(header('x-pagination-next')) || countShowsMore };
}

/**
 * Fetch a complete collection, using Taiga pagination headers or a results envelope.
 * The caller controls the destination; continuation values are only page hints.
 */
export async function fetchAllPaginated(fetchFunction, initialParams = {}, maxPages = 100) {
  const allItems = [];
  for (let page = 1; page <= maxPages; page++) {
    let result;
    try {
      result = readPage(await fetchFunction({ ...initialParams, page }), page);
    } catch (cause) {
      throw new Error(`Pagination failed at page ${page}`, { cause });
    }
    if (result.hasMore && result.items.length === 0) {
      throw new Error(`Empty page ${page} advertised more results`);
    }
    allItems.push(...result.items);
    if (!result.hasMore) return allItems;
  }
  throw new Error(`Pagination exceeded maximum page limit (${maxPages}); results are incomplete`);
}
