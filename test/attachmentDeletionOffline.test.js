import assert from 'node:assert/strict';
import test from 'node:test';

import { TaigaService } from '../src/taigaService.js';
import * as attachmentTools from '../src/tools/attachmentTools.js';

const input = { projectId: 8, itemId: 19, attachmentId: 73, confirmName: 'fixture.txt' };

function fixture({ metadata = { project: 8, object_id: 19, id: 73, name: 'fixture.txt' },
  postDeleteStatus = 404, writeError = false } = {}) {
  const calls = [];
  let deleted = false;
  const service = new TaigaService({ clientFactory: async () => ({
    get: async (path, config) => {
      assert.equal(config.maxRedirects, 0);
      calls.push(['get', path]);
      return deleted ? {status:postDeleteStatus} : {status:200,data:metadata};
    },
    delete: async (path, config) => {
      assert.equal(config.maxRedirects, 0);
      calls.push(['delete', path]);
      if(writeError) throw new Error('synthetic timeout');
      deleted=true;
      return {status:204};
    },
  }) });
  return { service, calls };
}

test('uses the exact attachment route for issues, tasks and stories, and checks absence', async () => {
  for (const [itemType, root] of [['issue','issues'],['task','tasks'],['user_story','userstories']]) {
    const { service, calls } = fixture();
    const r=await service.deleteAttachment({...input,itemType});
    assert.equal(r.deleted,true);
    assert.deepEqual(calls,[['get',`/${root}/attachments/73`],['delete',`/${root}/attachments/73`],['get',`/${root}/attachments/73`]]);
  }
});

test('rejects unconfirmed project, owner, name or attachment identity before the DELETE', async () => {
  for (const override of [{project:7},{object_id:18},{name:'different.txt'},{id:72}]) {
    const { service, calls }=fixture({metadata:{project:8,object_id:19,name:'fixture.txt',id:73,...override}});
    await assert.rejects(service.deleteAttachment({...input,itemType:'task'}), /no deletion attempted/);
    assert.deepEqual(calls,[['get','/tasks/attachments/73']]);
  }
});

test('does not repeat a DELETE after a timeout or a still-visible attachment', async () => {
  for (const opts of [{writeError:true},{postDeleteStatus:200}]) {
    const { service, calls }=fixture(opts);
    await assert.rejects(service.deleteAttachment({...input,itemType:'task'}), /not confirmed.*do not retry/i);
    assert.equal(calls.filter(([verb])=>verb==='delete').length,1);
  }
});

test('the MCP handler requires the complete attachment target and title', async () => {
  assert.equal(typeof attachmentTools.createDeleteAttachmentTool,'function');
  const { service, calls }=fixture();
  const tool=attachmentTools.createDeleteAttachmentTool({service,resolveProject:async()=>8});
  assert.equal((await tool.handler({attachmentId:73})).isError,true);
  assert.deepEqual(calls,[]);
  const r=await tool.handler({projectIdentifier:'qa',itemType:'task',itemId:19,attachmentId:73,confirmName:'fixture.txt'});
  assert.equal(r.isError,undefined);
  assert.equal(JSON.parse(r.content[0].text).deleted,true);
});
