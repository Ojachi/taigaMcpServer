import assert from 'node:assert/strict';
import test from 'node:test';

import { TaigaService } from '../src/taigaService.js';
import * as taskTools from '../src/tools/taskTools.js';
import { toolRegistry } from '../src/tools/index.js';

function fixture(get) {
  const calls = [];
  const service = new TaigaService({ clientFactory: async () => ({
    get: async (path, options) => {
      calls.push([path, options?.params]);
      return get(path, options?.params);
    },
  }) });
  return { calls, service };
}

test('task lookup by ref is project-scoped and exposes the distinct internal id', async () => {
  const task = { id: 900, ref: 17, project: 4, user_story: 31, version: 2 };
  const { service, calls } = fixture(() => ({ data: task }));
  const { getTaskByRefTool } = taskTools.createTaskReadTools({ service, resolveProject: async () => 4 });
  const output = await getTaskByRefTool.handler({ projectIdentifier: 'qa', taskRef: 17 });
  assert.equal(output.isError, undefined);
  assert.deepEqual(JSON.parse(output.content[0].text), task);
  assert.deepEqual(calls, [['/tasks/by_ref', { project: 4, ref: 17 }]]);
});

test('task lookup by internal id does not fall back to a reference', async () => {
  const { service, calls } = fixture(path => {
    assert.equal(path, '/tasks/900');
    return { data: { id: 900, ref: 17, project: 4 } };
  });
  assert.equal((await service.getTask(900)).ref, 17);
  assert.deepEqual(calls, [['/tasks/900', undefined]]);
});

test('rejects a task response for an unexpected project or reference', async () => {
  for (const value of [{ project: 9, ref: 17 }, { project: 4, ref: 99 }]) {
    const { service, calls } = fixture(() => ({ data: { id: 900, ...value } }));
    await assert.rejects(service.getTaskByRef(4, 17), /does not match/);
    assert.equal(calls.length, 1);
  }
});

test('listTasks preserves project and parent story filters across all pages', async () => {
  const { service, calls } = fixture((_path, { page }) => ({
    data: [{ id: page }],
    headers: { 'x-pagination-next': page === 1 ? '2' : '' },
  }));
  assert.deepEqual(await service.listTasks(4, 31), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(calls, [
    ['/tasks', { project: 4, user_story: 31, page: 1 }],
    ['/tasks', { project: 4, user_story: 31, page: 2 }],
  ]);
});

test('history and issue attachments paginate using the known internal id', async () => {
  const { service, calls } = fixture((_path, { page }) => ({
    data: { results: [{ id: page }], next: page === 1 ? '/?page=2' : null },
  }));
  assert.deepEqual(await service.getItemHistory('task', 900), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(await service.listAttachments('issue', 901, 4), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(calls, [
    ['/history/task/900', { page: 1 }],
    ['/history/task/900', { page: 2 }],
    ['/issues/attachments', { project: 4, object_id: 901, page: 1 }],
    ['/issues/attachments', { project: 4, object_id: 901, page: 2 }],
  ]);
});

test('registers new task reads without replacing the existing create tool', () => {
  assert.deepEqual(toolRegistry.tasks.map(item => item.name).slice(0, 4), [
    'createTask', 'listTasks', 'getTask', 'getTaskByRef',
  ]);
});

test('exposes destination task status IDs from the selected project', async () => {
  const statuses = [{ id: 12, name: 'Rejected' }];
  const { service, calls } = fixture(() => ({ data: statuses }));
  const { listTaskStatusesTool } = taskTools.createTaskReadTools({ service, resolveProject: async () => 4 });
  const result = await listTaskStatusesTool.handler({ projectIdentifier: 'qa' });
  assert.equal(result.isError, undefined);
  assert.deepEqual(JSON.parse(result.content[0].text), statuses);
  assert.deepEqual(calls, [['/task-statuses', { project: 4 }]]);
  assert.ok(toolRegistry.tasks.some(tool => tool.name === 'listTaskStatuses'));
});
