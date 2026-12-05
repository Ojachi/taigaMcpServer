import { z } from 'zod';

import { API_ENDPOINTS } from '../constants.js';
import { createAuthenticatedClient } from '../taigaAuth.js';
import { createErrorResponse, createSuccessResponse, resolveProjectId } from '../utils.js';

const id = z.number().int().positive().safe();
const version = z.number().int().nonnegative().safe();
const target = {
  projectIdentifier: z.string().regex(/^[a-z0-9_-]+$/i)
    .refine(value => Number.isNaN(Number(value)) || /^[1-9]\d*$/.test(value))
    .describe('Decimal project ID or slug'),
  recordId: id.describe('Internal record ID, not the visible reference'),
  expectedRef: id.describe('Visible reference from the record you reviewed'),
  expectedVersion: version.describe('Version from the record you reviewed'),
};
const validDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, 'Expected a real calendar date');
const commonChanges = {
  subject: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  assigned_to: id.nullable().optional(),
  due_date: validDate.nullable().optional(),
  status: id.optional(),
  tags: z.array(z.string().trim().min(1)).optional(),
};
const issueChanges = { priority: id.optional(), severity: id.optional(), type: id.optional() };
const request = { maxRedirects: 0 };

function sameField(field, actual, expected) {
  if (field !== 'tags') return actual === expected;
  if (!Array.isArray(actual)) return false;
  const names = actual.map(tag => Array.isArray(tag) ? tag[0] : tag);
  return JSON.stringify(names.sort()) === JSON.stringify([...expected].sort());
}

export function createRecordWriteTools({ clientFactory = createAuthenticatedClient, resolveProject = resolveProjectId } = {}) {
  function define(kind, endpoint, deleting) {
    const name = `${deleting ? 'delete' : 'update'}${kind === 'task' ? 'Task' : 'Issue'}`;
    const changes = z.object({
      ...commonChanges, ...(kind === 'issue' ? issueChanges : {}),
    }).strict().refine(value => Object.keys(value).some(key => value[key] !== undefined));
    const schema = deleting
      ? { ...target, confirmSubject: z.string().min(1).describe('Exact title explicitly confirmed for permanent deletion') }
      : { ...target, changes: changes.describe('Only the Taiga fields explicitly approved for editing') };
    const input = z.object(schema).strict();

    return {
      name, schema,
      handler: async args => {
        const parsed = input.safeParse(args);
        if (!parsed.success) return createErrorResponse('Invalid record identity, dates, or fields');
        const { projectIdentifier, recordId, expectedRef, expectedVersion, confirmSubject, changes } = parsed.data;
        const path = `${endpoint}/${recordId}`;
        const result = fields => createSuccessResponse(JSON.stringify({
          project: fields.project, id: recordId, ref: expectedRef, ...fields.data,
        }));
        let project, client, current;
        const isTarget = row => row?.id === recordId && row.ref === expectedRef && row.project === project;
        try {
          project = Number(await resolveProject(projectIdentifier));
          if (!id.safeParse(project).success) return createErrorResponse('Project could not be verified');
          client = await clientFactory();
          current = (await client.get(path, request)).data;
        } catch {
          return createErrorResponse('Record preflight failed; no write attempted');
        }
        if (!isTarget(current) || current.version !== expectedVersion || (deleting && current.subject !== confirmSubject)) {
          return createErrorResponse('Project, reference, ID, version or confirmed title did not match; no write attempted');
        }

        try {
          if (deleting) {
            // Taiga DELETE has no documented version precondition; the fresh read is not a transaction.
            const response = await client.delete(path, request);
            if (response.status !== 204) throw new Error('Unexpected deletion response');
            const readback = await client.get(path, { ...request, validateStatus: status => [200, 404, 410].includes(status) });
            if (![404, 410].includes(readback.status)) throw new Error('Record is still visible');
            return result({ project, data: { deleted: true } });
          }
          const fields = Object.keys(changes);
          if (fields.every(key => sameField(key, current[key], changes[key]))) {
            return result({ project, data: { updated: false, version: expectedVersion, verifiedFields: fields } });
          }
          const response = await client.patch(path, { ...changes, version: expectedVersion }, request);
          const saved = (await client.get(path, request)).data;
          if (!isTarget(saved) || !version.safeParse(saved.version).success || saved.version <= expectedVersion ||
              saved.version !== response.data?.version || !fields.every(key => sameField(key, saved[key], changes[key]))) {
            throw new Error('Update could not be verified');
          }
          return result({ project, data: { updated: true, version: saved.version, verifiedFields: fields } });
        } catch {
          return createErrorResponse(`${name} for #${expectedRef} not confirmed. Do not retry before checking Taiga.`);
        }
      },
    };
  }

  return {
    updateTaskTool: define('task', API_ENDPOINTS.TASKS, false),
    deleteTaskTool: define('task', API_ENDPOINTS.TASKS, true),
    updateIssueTool: define('issue', API_ENDPOINTS.ISSUES, false),
    deleteIssueTool: define('issue', API_ENDPOINTS.ISSUES, true),
  };
}

export const { updateTaskTool, deleteTaskTool, updateIssueTool, deleteIssueTool } = createRecordWriteTools();
