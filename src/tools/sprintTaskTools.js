import { z } from 'zod';

import { TaigaService } from '../taigaService.js';
import { createErrorResponse, createSuccessResponse, resolveProjectId } from '../utils.js';

const id = z.number().int().positive().safe();
const version = z.number().int().nonnegative().safe();
const schema = {
  projectIdentifier: z.string().regex(/^[a-z0-9_-]+$/i)
    .refine(value => Number.isNaN(Number(value)) || /^[1-9]\d*$/.test(value))
    .describe('Decimal project ID or slug'),
  milestoneId: id.describe('Internal sprint ID from listMilestones'),
  expectedMilestoneName: z.string().trim().min(1).describe('Exact name of the sprint as reviewed'),
  subject: z.string().trim().min(1),
  description: z.string().optional(),
  statusId: id.optional().describe('Status ID from listTaskStatuses for this project'),
  tags: z.array(z.string().trim().min(1)).refine(tags => new Set(tags).size === tags.length).optional(),
};
const input = z.object(schema).strict();

function tagsMatch(actual, expected) {
  if (!Array.isArray(actual)) return false;
  return JSON.stringify(actual.map(tag => Array.isArray(tag) ? tag[0] : tag).sort())
    === JSON.stringify([...expected].sort());
}

export function createSprintTaskTool({ service = new TaigaService(), resolveProject = resolveProjectId } = {}) {
  return {
    name: 'createTaskInSprint',
    schema,
    handler: async args => {
      const parsed = input.safeParse(args);
      if (!parsed.success) return createErrorResponse('Invalid project, sprint identity, or task fields');
      const { projectIdentifier, milestoneId, expectedMilestoneName, subject, description, statusId, tags } = parsed.data;
      let project;
      try {
        project = Number(await resolveProject(projectIdentifier));
        if (!id.safeParse(project).success) return createErrorResponse('Project could not be verified');
        const sprint = await service.getMilestone(milestoneId);
        if (sprint?.id !== milestoneId || sprint.project !== project ||
            sprint.name !== expectedMilestoneName || sprint.closed !== false) {
          return createErrorResponse('Sprint identity, project, or open status did not match; no task created');
        }
        if (statusId !== undefined) {
          const statuses = await service.getTaskStatuses(project);
          if (!statuses.some(status => status.id === statusId)) {
            return createErrorResponse('Status is not defined in this project; no task created');
          }
        }
      } catch {
        return createErrorResponse('Sprint or task status preflight failed; no task created');
      }

      let created;
      try {
        created = await service.createTask({
          project, milestone: milestoneId, subject,
          ...(description !== undefined && { description }),
          ...(statusId !== undefined && { status: statusId }),
          ...(tags !== undefined && { tags }),
        });
      } catch {
        return createErrorResponse('Task creation not confirmed. Check Taiga before retrying.');
      }
      if (!id.safeParse(created?.id).success || !id.safeParse(created?.ref).success || created.project !== project) {
        return createErrorResponse('Task creation returned no confirmed identity. Check Taiga before retrying.');
      }
      const incomplete = createErrorResponse(`Created task #${created.ref} (internal ID ${created.id}), but readback did not match. Do not retry creation.`);
      try {
        const saved = await service.getTask(created.id);
        if (saved?.id !== created.id || saved.ref !== created.ref || saved.project !== project ||
            saved.milestone !== milestoneId || saved.user_story !== null || saved.subject !== subject ||
            !version.safeParse(saved.version).success ||
            (description !== undefined && saved.description !== description) ||
            (statusId !== undefined && saved.status !== statusId) ||
            (tags !== undefined && !tagsMatch(saved.tags, tags))) return incomplete;
        return createSuccessResponse(JSON.stringify({
          id: saved.id, ref: saved.ref, project, milestone: milestoneId, version: saved.version,
        }));
      } catch {
        return incomplete;
      }
    },
  };
}

export const createTaskInSprintTool = createSprintTaskTool();
