import assert from 'node:assert/strict';
import test from 'node:test';

import { toolRegistry } from '../src/tools/index.js';
import { createSprintTaskTool as factory } from '../src/tools/sprintTaskTools.js';
const args = { projectIdentifier: 'qa', milestoneId: 23, expectedMilestoneName: 'Sprint 5',
  subject: 'Synthetic standalone task', description: 'Test description', statusId: 4, tags: ['qa-smoke'] };

function fixture({ milestone = { id: 23, project: 8, closed: false, name: 'Sprint 5' },
  status = { id: 4 }, lostResponse = false, savedOverride = {} } = {}) {
  assert.equal(typeof factory, 'function');
  const calls = [];
  let saved;
  const service = {
    getMilestone: async id => { calls.push(['sprint', id]); return milestone; },
    getTaskStatuses: async project => { calls.push(['statuses', project]); return [status]; },
    createTask: async payload => {
      calls.push(['post', payload]);
      if (lostResponse) throw new Error('synthetic timeout');
      saved = { id: 901, ref: 42, version: 1, user_story: null, ...payload,
        tags: payload.tags?.map(tag => [tag, null]), ...savedOverride };
      return { id: 901, project: 8, ref: 42 };
    },
    getTask: async id => { calls.push(['get', id]); return saved; },
  };
  return { calls, tool: factory({ service, resolveProject: async () => 8 }) };
}

test('creates one standalone task and verifies its sprint and saved fields', async () => {
  const {calls,tool}=fixture();
  const r=await tool.handler(args);
  assert.equal(r.isError, undefined);
  assert.deepEqual(JSON.parse(r.content[0].text), {id:901,ref:42,project:8,milestone:23,version:1});
  assert.deepEqual(calls, [['sprint',23],['statuses',8],['post',{
    project:8,milestone:23,subject:args.subject,description:args.description,status:4,tags:['qa-smoke'],
  }],['get',901]]);
});

test('does not create a task in a closed, mismatched, or other-project sprint', async () => {
  for(const override of [{closed:true},{name:'Sprint 6'},{project:12}]) {
    const {calls,tool}=fixture({ milestone:{id:23,project:8,closed:false,name:'Sprint 5',...override} });
    const r=await tool.handler(args);
    assert.equal(r.isError, true);
    assert.deepEqual(calls,[['sprint',23]]);
  }
});

test('rejects a status outside the project and does not discard unsupported extra inputs', async () => {
  const {calls,tool}=fixture({status:{id:5}});
  assert.equal((await tool.handler({...args,userStoryId:25})).isError,true);
  assert.deepEqual(calls,[]);
  assert.equal((await tool.handler(args)).isError,true);
  assert.deepEqual(calls,[['sprint',23],['statuses',8]]);
});

test('keeps the created identity when readback mismatches and never repeats a POST', async () => {
  const mismatched=fixture({savedOverride:{milestone:null}});
  const r=await mismatched.tool.handler(args);
  assert.equal(r.isError,true);
  assert.match(r.content[0].text,/#42.*do not retry/i);
  assert.equal(mismatched.calls.filter(([kind])=>kind==='post').length,1);
  const ambiguous=fixture({lostResponse:true});
  const other=await ambiguous.tool.handler(args);
  assert.equal(other.isError,true);
  assert.match(other.content[0].text,/not confirmed.*before retrying/i);
  assert.equal(ambiguous.calls.filter(([kind])=>kind==='post').length,1);
});

test('registers standalone sprint creation without replacing story-linked task creation', () => {
  assert.ok(toolRegistry.tasks.some(tool=>tool.name==='createTaskInSprint'));
  const old=toolRegistry.tasks.find(tool=>tool.name==='createTask');
  assert.equal(old.schema.userStoryIdentifier.safeParse(undefined).success,false);
});
