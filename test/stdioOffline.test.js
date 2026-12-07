import assert from 'node:assert/strict';
import { existsSync, lstatSync } from 'node:fs';
import test from 'node:test';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('local MCP starts without credentials and advertises QA tools', { timeout: 10_000 }, async () => {
  // The entry point loads .env; refuse to spawn it if the test could use actual credentials.
  let dotenvPresent = existsSync(new URL('../.env', import.meta.url));
  try {
    dotenvPresent ||= lstatSync(new URL('../.env', import.meta.url)).isSymbolicLink();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  assert.equal(dotenvPresent, false, 'Run this check from a disposable checkout without .env');
  const client = new Client({ name: 'offline-qa-smoke', version: '1.0.0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['src/index.js'],
    env: { TAIGA_USERNAME: '', TAIGA_PASSWORD: '' },
  }));
  try {
    const { tools } = await client.listTools();
    const expected = ['createTask', 'listTasks', 'getTask', 'getTaskByRef', 'listTaskStatuses',
      'listAttachments', 'downloadAttachment', 'createIssue', 'commentAndTransitionTask',
      'updateTask', 'deleteTask', 'updateIssue', 'deleteIssue', 'createTaskInSprint'];
    for (const name of expected) assert.ok(tools.some(tool => tool.name === name), name);
  } finally {
    await client.close();
  }
});
