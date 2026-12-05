import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { downloadAttachmentSafely as download } from '../src/attachmentDownload.js';
import { TaigaService } from '../src/taigaService.js';
import { downloadAttachmentTool } from '../src/tools/attachmentTools.js';
const bytes = Buffer.from('Test attachment, not project data\n');
const signed = 'https://media.example.invalid/evidence.txt?token=opaque-fixture';
const mediaOrigins = 'https://media.example.invalid';

async function fixture(t, overrides = {}) {
  assert.equal(typeof download, 'function', 'safe attachment download must be implemented');
  const root = await mkdtemp(join(tmpdir(), 'taiga-attachment-test-'));
  t.after(() => rm(root, { recursive: true }));
  const calls = [];
  const {
    metadata = { id: 17, name: 'evidence.txt', url: `${signed}#refresh-fixture`, size: 1 },
    fetchMedia = async () => new Response(bytes),
    endpoint = '/tasks/attachments', ...rest
  } = overrides;
  return {
    root, calls,
    run: options => download({
      client: { defaults: { baseURL: 'https://api.example.invalid/api/v1' }, get: async (path, config) => {
        calls.push(['metadata', path, config]); return { data: metadata };
      } },
      endpoint, attachmentId: 17, mediaOrigins, downloadRoot: root,
      fetchMedia: async (url, options) => { calls.push(['media', url.href, options]); return fetchMedia(url, options); },
      ...rest, ...options,
    }),
  };
}

test('reads task metadata and downloads the signed URL without credentials or redirects', async t => {
  const { run, calls, root } = await fixture(t);
  const result = await run();
  assert.equal(result.size, bytes.length);
  assert.deepEqual(await readFile(join(root, 'evidence.txt')), bytes);
  assert.deepEqual(calls[0], ['metadata', '/tasks/attachments/17', { maxRedirects: 0, timeout: 15000 }]);
  assert.deepEqual(calls[1].slice(0, 2), ['media', signed]);
  assert.equal(calls[1][2].credentials, 'omit');
  assert.equal(calls[1][2].redirect, 'error');
  assert.equal(calls[1][2].headers, undefined);
  assert.ok(downloadAttachmentTool.schema.itemType);
});

test('rejects a different origin, wrong metadata identity, or invalid name before requesting media', async t => {
  for (const invalid of [
    { url: 'https://other.example.invalid/evidence.txt' },
    { id: 18 },
    { name: '../outside.txt' },
  ]) {
    const { run, calls, root } = await fixture(t, {
      metadata: { id: 17, name: 'evidence.txt', url: signed, ...invalid },
    });
    await assert.rejects(run());
    assert.equal(calls.length, 1);
    assert.deepEqual(await readdir(root), []);
  }
});

test('does not overwrite local files or write outside the configured folder', async t => {
  const { run, root } = await fixture(t);
  const file = join(root, 'evidence.txt');
  await writeFile(file, 'original');
  await assert.rejects(run(), /already exists/);
  await assert.rejects(run({ downloadPath: '../outside.txt' }), /outside/);
  assert.equal(await readFile(file, 'utf8'), 'original');
  assert.deepEqual(await readdir(root), ['evidence.txt']);
});

test('fails on incomplete or oversized downloads without writing a partial file', async t => {
  for (const [fetchMedia, expected] of [
    [async () => new Response(bytes, {status: 206}), /HTTP 206/],
    [async () => new Response(bytes), /size limit/],
  ]) {
    const { run, root } = await fixture(t, { fetchMedia, maxBytes: 3 });
    await assert.rejects(run(), expected);
    assert.deepEqual(await readdir(root), []);
  }
});

test('does not expose signed query parameters in media errors', async t => {
  const { run } = await fixture(t, { fetchMedia: async () => { throw new Error(signed); } });
  await assert.rejects(run(), error => !error.message.includes('opaque-fixture') && /media request/.test(error.message));
});

test('routes each owner type to its metadata endpoint, keeping the issue default', async () => {
  const paths = [];
  const service = new TaigaService({ clientFactory: async () => ({
    defaults: { baseURL: 'https://api.example.invalid/api/v1' },
    get: async path => {
      paths.push(path);
      return { data: { id: 17, url: 'http://media.example.invalid/example.txt' } };
    },
  }) });
  for (const owner of ['task', 'user_story', undefined]) {
    await assert.rejects(service.downloadAttachment(17, undefined, owner), /HTTPS/);
  }
  assert.deepEqual(paths, ['/tasks/attachments/17', '/userstories/attachments/17', '/issues/attachments/17']);
});
