import { link, lstat, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const timeout = 15_000;
const defaultLimit = 20 * 1024 * 1024;

function httpsUrl(value) {
  let url;
  try { url = new URL(value); } catch { throw new Error('Expected an absolute HTTPS media URL'); }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Expected an HTTPS media URL without credentials in the address');
  }
  return url;
}

function allowedOrigins(apiUrl, extra) {
  const origins = new Set([httpsUrl(apiUrl).origin]);
  for (const value of extra.split(',').map(item => item.trim()).filter(Boolean)) {
    const url = httpsUrl(value);
    if (url.pathname !== '/' || url.search || url.hash || url.hostname.includes('*')) {
      throw new Error('TAIGA_MEDIA_ORIGINS must contain exact HTTPS origins');
    }
    origins.add(url.origin);
  }
  return origins;
}

function filenameOnly(value) {
  if (typeof value !== 'string' || !value.trim() || value === '.' || value === '..' ||
      /[/\\\x00-\x1f\x7f]/.test(value) || value.includes(':')) {
    throw new Error('Attachment filename is invalid');
  }
  return value;
}

function within(root, path) {
  const rel = relative(root, path);
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`);
}

async function info(path) {
  try { return await lstat(path); } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

async function destination(root, downloadPath, filename) {
  const actualRoot = await realpath(root);
  let path = resolve(actualRoot, downloadPath ?? filename);
  if (!within(actualRoot, path)) throw new Error('Download destination is outside the configured folder');
  if ((await info(path))?.isDirectory()) path = join(path, filename);
  const directory = await realpath(dirname(path));
  if (!within(actualRoot, directory)) throw new Error('Download destination is outside the configured folder');
  const final = join(directory, filenameOnly(basename(path)));
  if (await info(final)) throw new Error('Download destination already exists');
  return final;
}

async function readMedia(url, fetchMedia, maxBytes) {
  let response;
  try {
    // Signed URL only; never reuse the authenticated Taiga API transport.
    response = await fetchMedia(url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(timeout) });
  } catch { throw new Error('Taiga media request failed or was redirected'); }
  if (response.status !== 200 || !response.body) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`Taiga media response not usable (HTTP ${response.status})`);
  }
  const declared = response.headers.get('content-length');
  if (declared !== null && Number(declared) > maxBytes) {
    await response.body.cancel().catch(() => {});
    throw new Error('Attachment exceeds download size limit');
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > maxBytes) break;
      chunks.push(chunk);
    }
  } catch { throw new Error('Attachment transfer did not complete'); }
  if (size > maxBytes) throw new Error('Attachment exceeds download size limit');
  if (declared !== null && !response.headers.get('content-encoding') && Number(declared) !== size) {
    throw new Error('Attachment transfer length did not match');
  }
  return Buffer.concat(chunks, size);
}

export async function downloadAttachmentSafely({
  client, endpoint, attachmentId, downloadPath, fetchMedia = fetch,
  mediaOrigins = process.env.TAIGA_MEDIA_ORIGINS ?? '',
  downloadRoot = process.env.TAIGA_DOWNLOAD_ROOT ?? process.cwd(),
  maxBytes = defaultLimit,
}) {
  if (!Number.isSafeInteger(attachmentId) || attachmentId < 1) throw new Error('Invalid attachment ID');
  const origins = allowedOrigins(client.defaults?.baseURL, mediaOrigins);
  let metadata;
  try {
    metadata = (await client.get(`${endpoint}/${attachmentId}`, { maxRedirects: 0, timeout })).data;
  } catch (error) {
    const status = error.response?.status;
    throw new Error(`Taiga attachment metadata unavailable${Number.isInteger(status) ? ` (HTTP ${status})` : ''}`);
  }
  if (metadata?.id !== attachmentId) throw new Error('Attachment metadata does not match the requested ID');
  const url = httpsUrl(metadata.url);
  if (!origins.has(url.origin)) throw new Error('Attachment origin is not allowed; no media request made');
  url.hash = '';
  const filename = filenameOnly(metadata.name ?? `attachment_${attachmentId}`);
  const savedPath = await destination(downloadRoot, downloadPath, filename);
  const content = await readMedia(url, fetchMedia, maxBytes);

  const temp = await mkdtemp(join(dirname(savedPath), '.taiga-download-'));
  try {
    const staged = join(temp, 'content');
    await writeFile(staged, content, { mode: 0o600, flag: 'wx' });
    await link(staged, savedPath);
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Download destination already exists');
    throw new Error('Could not save attachment in the configured folder');
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
  return { filename, savedPath, size: content.length };
}
