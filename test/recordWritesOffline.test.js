import assert from 'node:assert/strict';
import test from 'node:test';

import { toolRegistry } from '../src/tools/index.js';
import { createRecordWriteTools as makeTools } from '../src/tools/recordTools.js';
const initial = { id: 901, ref: 42, project: 8, version: 3, subject: 'Disposable fixture', status: 1 };
const target = { projectIdentifier: 'qa', recordId: 901, expectedRef: 42, expectedVersion: 3 };

function fixture({ row = initial, readback = {}, deleteStatus = 204, getAfterDelete = 404, patchError = false } = {}) {
  assert.equal(typeof makeTools, 'function', 'record write tools must be implemented');
  const calls = [];
  let exists = true;
  let saved = row;
  const client = {
    get: async (path, config) => {
      calls.push(['get', path]);
      assert.equal(config.maxRedirects, 0);
      return exists ? { status: 200, data: saved } : { status: getAfterDelete, data: {} };
    },
    patch: async (path, body, config) => {
      calls.push(['patch', path, body]);
      assert.equal(config.maxRedirects, 0);
      if (patchError) throw new Error('fixture timeout');
      saved = { ...saved, ...body, version: row.version + 1, ...readback };
      if (body.tags) saved.tags = body.tags.map(tag => [tag, null]);
      return { status: 200, data: saved };
    },
    delete: async (path, config) => {
      calls.push(['delete', path]);
      assert.equal(config.maxRedirects, 0);
      exists = false;
      return { status: deleteStatus };
    },
  };
  return { tools: makeTools({ resolveProject: async () => 8, clientFactory: async () => client }), calls };
}

test('edits a task by exact identity and confirms assigned user, tags, date, and description', async () => {
  const { tools, calls } = fixture();
  const changes = { assigned_to: 12, tags: ['qa'], due_date: '2026-12-31', description: 'edited' };
  const response = await tools.updateTaskTool.handler({ ...target, changes });
  assert.equal(response.isError, undefined);
  assert.equal(JSON.parse(response.content[0].text).version, 4);
  assert.deepEqual(calls, [
    ['get', '/tasks/901'], ['patch', '/tasks/901', { ...changes, version: 3 }], ['get', '/tasks/901'],
  ]);
});

test('edits issue metadata but rejects issue-only fields for a task', async () => {
  const { tools, calls } = fixture();
  const changes = { priority: 10, severity: 11, type: 12 };
  assert.ok((await tools.updateTaskTool.handler({ ...target, changes })).isError);
  assert.deepEqual(calls, []);
  assert.equal((await tools.updateIssueTool.handler({ ...target, changes })).isError, undefined);
  assert.deepEqual(calls, [
    ['get', '/issues/901'], ['patch', '/issues/901', { ...changes, version: 3 }], ['get', '/issues/901'],
  ]);
});

test('rejects an impossible date, mismatched project, or stale version before any write', async () => {
  for (const change of [{ row: { ...initial, project: 9 } }, { row: { ...initial, version: 4 } }, { invalidDate: true }]) {
    const { tools, calls } = fixture(change);
    const response = await tools.updateTaskTool.handler({
      ...target, changes: { due_date: change.invalidDate ? '2026-02-30' : '2026-12-31' },
    });
    assert.equal(response.isError, true);
    assert.ok(calls.every(([method]) => method === 'get'));
  }
});

test('reports a write timeout or mismatched readback without sending a second patch', async () => {
  for (const override of [{ patchError: true }, { readback: { status: 1 } }]) {
    const { tools, calls } = fixture(override);
    const response = await tools.updateIssueTool.handler({ ...target, changes: { status: 2 } });
    assert.equal(response.isError, true);
    assert.match(response.content[0].text, /not confirmed.*do not retry/i);
    assert.equal(calls.filter(([method]) => method === 'patch').length, 1);
  }
});

test('requires an exact title for deletion and verifies absence after one DELETE', async () => {
  for (const [name, path] of [['deleteTaskTool','/tasks/901'],['deleteIssueTool','/issues/901']]) {
    const mismatch = fixture();
    const result = await mismatch.tools[name].handler({ ...target, confirmSubject: 'Other fixture' });
    assert.equal(result.isError, true);
    assert.deepEqual(mismatch.calls, [['get', path]]);
    const { tools, calls } = fixture();
    const success = await tools[name].handler({ ...target, confirmSubject: initial.subject });
    assert.equal(success.isError, undefined);
    assert.equal(JSON.parse(success.content[0].text).deleted, true);
    assert.deepEqual(calls, [['get', path], ['delete', path], ['get', path]]);
  }
});

test('does not claim deletion or retry if the record remains visible', async () => {
  const { tools, calls } = fixture({ getAfterDelete: 200 });
  const response = await tools.deleteIssueTool.handler({ ...target, confirmSubject: initial.subject });
  assert.equal(response.isError, true);
  assert.match(response.content[0].text, /not confirmed.*do not retry/i);
  assert.equal(calls.filter(([method]) => method === 'delete').length, 1);
});

test('registers edits and deletion alongside existing task and issue tools', () => {
  for (const [key, expected] of [['tasks', ['createTask','updateTask','deleteTask']], ['issues', ['createIssue','updateIssue','deleteIssue']]]) {
    for (const name of expected) assert.ok(toolRegistry[key].some(tool => tool.name === name), name);
  }
});
