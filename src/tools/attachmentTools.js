/**
 * Attachment management tools for Taiga MCP Server
 * Handles file uploads, downloads, listing, and deletion for Issues, User Stories, and Tasks
 */

import { z } from 'zod';
import { TaigaService } from '../taigaService.js';
import { createSuccessResponse, createErrorResponse, resolveProjectId } from '../utils.js';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants.js';

const taigaService = new TaigaService();

/**
 * Upload attachment tool
 * Uploads a file attachment to an Issue, User Story, or Task
 */
export const uploadAttachmentTool = {
  name: 'uploadAttachment',
  description: 'Upload a file attachment to an Issue, User Story, or Task. Provide either filePath (recommended) or fileData+fileName.',
  schema: {
    itemType: z.enum(['issue', 'user_story', 'task']).describe('Type of item to attach file to'),
    itemId: z.union([z.number(), z.string()]).transform(val => typeof val === 'string' ? parseInt(val) : val).describe('ID of the item to attach file to'),
    projectIdentifier: z.string().optional().describe('Project ID or slug (required for issues)'),
    // 主要方式：文件路徑 (Claude Client 支援)
    filePath: z.string().optional().describe('File path - supports absolute paths, relative paths, or just filename (will search common locations)'),
    // 進階方式：直接 Base64 數據 (程式化使用)
    fileData: z.string().optional().describe('Base64 encoded file data (for programmatic use)'),
    fileName: z.string().optional().describe('Original file name (required with fileData)'),
    mimeType: z.string().optional().describe('MIME type of the file (auto-detected if not provided)'),
    description: z.string().optional().describe('Optional description for the attachment')
  },
  
  handler: async ({ itemType, itemId, projectIdentifier, fileData, fileName, mimeType, filePath, description }) => {
    try {
      if (!taigaService.isAuthenticated()) {
        return createErrorResponse(ERROR_MESSAGES.AUTHENTICATION_FAILED);
      }

      // 對於issues，projectIdentifier是必需的
      if (itemType === 'issue' && !projectIdentifier) {
        return createErrorResponse('Project identifier is required when uploading attachments to issues. Please provide projectIdentifier parameter.');
      }

      // 解析項目ID並驗證item存在
      let actualItemId = itemId;
      if (itemType === 'issue' && projectIdentifier) {
        const projectId = await resolveProjectId(projectIdentifier);
        // 先嘗試作為ref number，再嘗試作為直接ID
        try {
          const actualItem = await taigaService.getIssueByRef(itemId, projectId);
          actualItemId = actualItem.id;
        } catch (refError) {
          try {
            const actualItem = await taigaService.getIssue(itemId);
            if (actualItem.project !== projectId) {
              throw new Error(`Issue #${itemId} does not belong to project ${projectIdentifier}`);
            }
            actualItemId = actualItem.id;
          } catch (idError) {
            throw new Error(`Issue #${itemId} not found in project ${projectIdentifier}`);
          }
        }
      }

      // 智能檢測使用哪種上傳模式
      let uploadResult;
      if (filePath) {
        // 主要方式：使用文件路徑 (Claude Client 支援)
        uploadResult = await taigaService.uploadAttachmentFromPath(itemType, actualItemId, filePath, description);
      } else if (fileData && fileName) {
        // 進階方式：使用 Base64 數據 (程式化使用)
        uploadResult = await taigaService.uploadAttachment(itemType, actualItemId, fileData, fileName, mimeType, description);
      } else {
        throw new Error('Please provide either filePath (recommended for Claude Client) or fileData+fileName (for programmatic use)');
      }
      
      return createSuccessResponse(
        `${SUCCESS_MESSAGES.ATTACHMENT_UPLOADED}\n\n` +
        `**附件信息**\n` +
        `- 文件名: ${uploadResult.name}\n` +
        `- 大小: ${(uploadResult.size / 1024).toFixed(2)} KB\n` +
        `- 附件到: ${itemType} #${itemId}\n` +
        `- 上傳時間: ${new Date(uploadResult.created_date).toLocaleString()}\n` +
        `${uploadResult.description ? `- 描述: ${uploadResult.description}\n` : ''}`
      );
    } catch (error) {
      console.error('Error uploading attachment:', error);
      return createErrorResponse(`${ERROR_MESSAGES.FAILED_TO_UPLOAD_ATTACHMENT}: ${error.message}`);
    }
  }
};

/**
 * List attachments tool
 * Lists all attachments for an Issue, User Story, or Task
 */
export const listAttachmentsTool = {
  name: 'listAttachments',
  description: 'List all attachments for an Issue, User Story, or Task',
  schema: {
    itemType: z.enum(['issue', 'user_story', 'task']).describe('Type of item to list attachments for'),
    itemId: z.number().int().positive().safe().describe('Internal item ID, not the visible reference. Resolve the item first.'),
    projectIdentifier: z.string().min(1).optional().describe('Project ID or slug for the attachment query')
  },
  
  handler: async ({ itemType, itemId, projectIdentifier }) => {
    try {
      if (!taigaService.isAuthenticated()) {
        return createErrorResponse(ERROR_MESSAGES.AUTHENTICATION_FAILED);
      }

      const projectId = projectIdentifier === undefined ? undefined : await resolveProjectId(projectIdentifier);
      const attachments = await taigaService.listAttachments(itemType, itemId, projectId);
      
      if (attachments.length === 0) {
        return createSuccessResponse(
          `**${itemType} #${itemId} 附件列表**\n\n` +
          `暫無附件`
        );
      }

      const attachmentList = attachments.map(att => {
        const sizeKB = (att.size / 1024).toFixed(2);
        const uploadDate = new Date(att.created_date).toLocaleDateString();
        return (
          `**${att.name}**\n` +
          `   - ID: ${att.id}\n` +
          `   - 大小: ${sizeKB} KB\n` +
          `   - 上傳日期: ${uploadDate}\n` +
          `   - 上傳者: ${att.owner_name || '未知'}\n` +
          `${att.description ? `   - 描述: ${att.description}\n` : ''}`
        );
      }).join('\n');

      return createSuccessResponse(
        `**${itemType} #${itemId} 附件列表** (共 ${attachments.length} 個)\n\n` +
        attachmentList
      );
    } catch (error) {
      console.error('Error listing attachments:', error);
      return createErrorResponse(ERROR_MESSAGES.FAILED_TO_LIST_ATTACHMENTS);
    }
  }
};

/**
 * Download attachment tool
 * Downloads an attachment by ID
 */
export const downloadAttachmentTool = {
  name: 'downloadAttachment',
  description: 'Download an attachment by ID',
  schema: {
    attachmentId: z.number().int().positive().safe().describe('Internal attachment ID'),
    itemType: z.enum(['issue', 'user_story', 'task']).optional().describe('Attachment owner type; defaults to issue'),
    downloadPath: z.string().optional().describe('Optional destination under the configured download folder')
  },
  
  handler: async ({ attachmentId, downloadPath, itemType }) => {
    try {
      if (!taigaService.isAuthenticated()) {
        return createErrorResponse(ERROR_MESSAGES.AUTHENTICATION_FAILED);
      }

      const result = await taigaService.downloadAttachment(attachmentId, downloadPath, itemType);
      
      return createSuccessResponse(
        `${SUCCESS_MESSAGES.ATTACHMENT_DOWNLOADED}\n\n` +
        `**下載信息**\n` +
        `- 文件名: ${result.filename}\n` +
        `- 保存位置: ${result.savedPath}\n` +
        `- 文件大小: ${(result.size / 1024).toFixed(2)} KB`
      );
    } catch (error) {
      return createErrorResponse(error.message);
    }
  }
};

export function createDeleteAttachmentTool({ service = taigaService, resolveProject = resolveProjectId } = {}) {
  const id = z.number().int().positive().safe();
  const schema = {
    itemType: z.enum(['issue', 'user_story', 'task']),
    projectIdentifier: z.string().regex(/^[a-z0-9_-]+$/i)
      .refine(value => Number.isNaN(Number(value)) || /^[1-9]\d*$/.test(value))
      .describe('Decimal project ID or slug'),
    itemId: id.describe('Internal owner ID, not the visible reference'),
    attachmentId: id.describe('Internal attachment ID'),
    confirmName: z.string().refine(value => value.trim().length > 0).describe('Exact filename explicitly approved for deletion'),
  };
  const input = z.object(schema).strict();
  return {
    name: 'deleteAttachment',
    description: 'Delete one explicitly confirmed task, issue, or user story attachment',
    schema,
    handler: async args => {
      const parsed = input.safeParse(args);
      if (!parsed.success) return createErrorResponse('Invalid attachment identity or missing confirmation; no deletion attempted');
      const { projectIdentifier, ...target } = parsed.data;
      let projectId;
      try {
        projectId = Number(await resolveProject(projectIdentifier));
        if (!id.safeParse(projectId).success) throw new Error('Invalid project ID');
      } catch {
        return createErrorResponse('Project lookup failed; no deletion attempted');
      }
      try {
        return createSuccessResponse(JSON.stringify(await service.deleteAttachment({ ...target, projectId })));
      } catch (error) {
        return createErrorResponse(error.message);
      }
    },
  };
}

export const deleteAttachmentTool = createDeleteAttachmentTool();

/**
 * Register all attachment tools with the MCP server
 */
export function registerAttachmentTools(server) {
  server.tool(uploadAttachmentTool.name, uploadAttachmentTool.schema, uploadAttachmentTool.handler);
  server.tool(listAttachmentsTool.name, listAttachmentsTool.schema, listAttachmentsTool.handler);
  server.tool(downloadAttachmentTool.name, downloadAttachmentTool.schema, downloadAttachmentTool.handler);
  server.tool(deleteAttachmentTool.name, deleteAttachmentTool.schema, deleteAttachmentTool.handler);
}
