import assert from 'node:assert/strict';
import test from 'node:test';

import { TaigaService } from '../src/taigaService.js';
import * as issueTools from '../src/tools/issueTools.js';
import { toolRegistry } from '../src/tools/index.js';

const issue = { id: 901, ref: 42, project: 4, priority: 10, severity: 20, type: 30 };
function issueWriter(readBack = issue) {
  const calls = [];
  const service = {
    getIssuePriorities: async () => [{ name: 'High', id: 10 }],
    getIssueSeverities: async () => [{ name: 'Major', id: 20 }],
    getIssueTypes: async () => [{ name: 'Bug', id: 30 }],
    createIssue: async payload => { calls.push(['post', payload]); return issue; },
    getIssue: async id => { calls.push(['get', id]); return readBack; },
  };
  return { tool: issueTools.createIssueWriter({ service, resolveProject: async () => 4 }), calls };
}
const issueInput = { projectIdentifier: 'qa', subject: 'Fixture', priority: 'high', severity: 'Major', type: 'Bug' };

test('issue creation sends project metadata IDs and checks the stored values', async () => {
  const { tool, calls } = issueWriter();
  const result = await tool.handler(issueInput);
  assert.equal(result.isError, undefined);
  assert.match(result.content[0].text, /Reference: #42/);
  assert.match(result.content[0].text, /Priority: high\nSeverity: Major\nType: Bug/);
  assert.deepEqual(calls, [
    ['post', { project: 4, subject: 'Fixture', priority: 10, severity: 20, type: 30 }],
    ['get', 901],
  ]);
});

test('explicit but unknown issue metadata is rejected before creating anything', async () => {
  const { tool, calls } = issueWriter();
  const result = await tool.handler({ ...issueInput, severity: 'Unrecognized' });
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /severity/i);
  assert.deepEqual(calls, []);
});

test('a metadata readback mismatch identifies the created issue and does not post again', async () => {
  const { tool, calls } = issueWriter({ ...issue, priority: 11 });
  const result = await tool.handler(issueInput);
  assert.equal(result.isError, true);
  assert.match(result.content[0].text, /#42.*priority.*do not retry/is);
  assert.deepEqual(calls.map(([method]) => method), ['post', 'get']);
});

const input = { projectId: 4, taskRef: 17, taskId: 900, expectedVersion: 3, statusId: 12, comment: 'QA fixture' };
const task = { project: 4, ref: 17, id: 900, version: 3, status: 10 };
function transitionFixture({ resolved = task, writeError, keepOldComment = false } = {}) {
  const calls = [];
  let patched = false;
  const client = {
    get: async (path, options) => {
      calls.push(['get', path, options?.params]);
      if (path === '/tasks/by_ref') return { data: resolved };
      if (path === '/task-statuses') return { data: [{ id: 12, name: 'Rejected' }] };
      if (path === '/tasks/900') return { data: { ...resolved, version: 4, status: 12 } };
      if (path === '/history/task/900') {
        const old = { id: 'previous', comment: input.comment };
        return { data: patched && !keepOldComment ? [old, { id: 'new', comment: input.comment }] : [old] };
      }
      assert.fail(`Unexpected request: ${path}`);
    },
    patch: async (path, data) => {
      calls.push(['patch', path, data]);
      if (writeError) throw writeError;
      patched = true;
      return { data: { ...resolved, version: 4, status: 12 } };
    },
  };
  return { service: new TaigaService({ clientFactory: async () => client }), calls };
}

test('task transition submits one versioned patch, then confirms status and a new comment', async () => {
  const { service, calls } = transitionFixture();
  assert.deepEqual(await service.commentAndTransitionTask(input), {
    id: 900, ref: 17, project: 4, version: 4, status: 12, commentId: 'new',
  });
  assert.deepEqual(calls.filter(([method]) => method === 'patch'), [
    ['patch', '/tasks/900', { version: 3, status: 12, comment: 'QA fixture' }],
  ]);
  assert.deepEqual(calls.slice(-2).map(([, path]) => path), ['/tasks/900', '/history/task/900']);
  assert.ok(toolRegistry.tasks.some(tool => tool.name === 'commentAndTransitionTask'));
});

test('stale task versions or status outside the requested project prevent any write', async () => {
  for (const invalid of [{ expectedVersion: 2 }, { statusId: 99 }]) {
    const { service, calls } = transitionFixture();
    await assert.rejects(service.commentAndTransitionTask({ ...input, ...invalid }), /version|status/i);
    assert.equal(calls.some(([method]) => method === 'patch'), false);
  }
});

test('an old identical comment cannot confirm a new write', async () => {
  const { service, calls } = transitionFixture({ keepOldComment: true });
  await assert.rejects(service.commentAndTransitionTask(input), /not confirmed.*do not retry/i);
  assert.equal(calls.filter(([method]) => method === 'patch').length, 1);
});

test('an ambiguous write failure is not automatically retried', async () => {
  const { service, calls } = transitionFixture({ writeError: new Error('fixture timeout') });
  await assert.rejects(service.commentAndTransitionTask(input), /not confirmed.*do not retry/i);
  assert.equal(calls.filter(([method]) => method === 'patch').length, 1);
});
