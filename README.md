# 🚀 Taiga MCP Server

A **Model Context Protocol (MCP)** server for working with Taiga. This
[fork](https://github.com/Ojachi/taigaMcpServer) of
[`greddy7574/taigaMcpServer`](https://github.com/greddy7574/taigaMcpServer)
adds reliability and verification to common QA workflows.

[![Upstream npm version](https://badge.fury.io/js/taiga-mcp-server.svg)](https://badge.fury.io/js/taiga-mcp-server)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

## What this fork adds

| Workflow | What changed |
| --- | --- |
| Project reads | Paginated lists fail explicitly rather than silently returning partial results. Task lookup accepts a visible reference scoped to a project. |
| Tasks and issues | Create a standalone task in an open sprint, add a comment while changing a task's status, and update or delete a confirmed task or issue. Check identity, version where applicable, and the saved result. |
| Attachments | Download protected files without sending the API bearer token or cookies to the media endpoint. Before deleting an attachment, verify its project, owner, ID, and exact filename. |

**Migration note:** `deleteAttachment` no longer accepts only `attachmentId`.
See [File Attachments](#-file-attachments-4-tools) for the required fields. An
unconfirmed write is not safe to repeat until the record has been checked.

This fork runs locally over `stdio`. To use these changes, run the fork
checkout rather than the upstream npm package. Selected task and issue flows
were verified on disposable Taiga Cloud records; other paths, such as deleting
a user-story attachment, have offline coverage only. This is not full Taiga
API coverage; see the [coverage backlog](TAIGA_API_BACKLOG.md).

## ✨ Features

### 📊 Complete Project Management
- **Projects**: List and view project details
- **Sprints**: Create, list, and track sprint progress with detailed statistics
- **User Stories**: Create and manage user stories within projects
- **Tasks**: Create tasks linked to user stories or standalone tasks in an open sprint
- **Issues**: Full issue lifecycle management with sprint associations

### 🔗 Advanced Sprint-Issue Tracking
- View issues by sprint with complete relationship mapping
- Get detailed issue information including sprint assignments
- Track sprint progress with completion statistics
- Real-time status updates and progress monitoring

### 🚀 Batch Operations
- **Batch Create Issues**: Create multiple issues in one operation (up to 20)
- **Batch Create User Stories**: Bulk create user stories with story points
- **Batch Create Tasks**: Mass create tasks for specific user stories
- **Smart Error Handling**: Individual failures don't affect other items
- **Detailed Reporting**: Success/failure status for each item

### 🔍 Advanced Query Syntax
- **SQL-like Query Language**: Use `field:operator:value` syntax for precise searches
- **Logical Operators**: Combine conditions with AND, OR, NOT
- **Text Matching**: Fuzzy search, wildcards, and substring matching
- **Date Ranges**: Flexible time-based queries (today, last_week, >7d)
- **Sorting & Limiting**: ORDER BY and LIMIT clauses for result control

### 💬 Team Collaboration System
- **Comment Management**: Add, view, edit, and delete comments on any work item
- **Discussion Threads**: Complete comment history with user information
- **Team Communication**: Enhanced collaboration through structured discussions
- **Real-time Updates**: Immediate comment synchronization across team

### 📎 File Attachment Management
- **Flexible File Upload**: Support both file path and Base64 upload methods
- **Claude Client Integration**: Optimized for Claude Desktop file handling
- **Multi-format Support**: Images, documents, PDFs, and all major file types
- **Smart Path Resolution**: Automatic file path detection from common locations
- **Download Management**: Efficient file download with path management
- **Storage Organization**: Clean attachment management with descriptions

### 🏛️ Epic Management (Enterprise)
- **Large-scale Organization**: Create and manage Epic-level project components
- **Hierarchical Structure**: Link User Stories to Epics for complete project visibility
- **Progress Tracking**: Epic-level progress statistics and completion tracking
- **Enterprise Planning**: Support for roadmap planning and feature releases

### 📖 Wiki Management (Knowledge Base)
- **Documentation Hub**: Create and manage project Wiki pages for knowledge sharing
- **Markdown Support**: Full Markdown editing with rich content formatting
- **Flexible Identification**: Access pages by ID or user-friendly slug names
- **Collaboration Features**: Watch/unwatch pages for change notifications
- **Version Control**: Automatic versioning prevents edit conflicts
- **Content Organization**: Centralized documentation management per project

### 💬 Natural Language Interface
- **"List all projects"**
- **"Show me Sprint 5 progress statistics"**
- **"Create a high-priority bug issue in project X"**
- **"Which issues are assigned to Sprint 3?"**
- **"Get details for issue #123"**

## 🛠️ Installation & Setup

### Prerequisites
- **Node.js** (v14 or higher) - [Download here](https://nodejs.org)
- **Taiga account** with API access

### Run this fork locally

From the checkout, install the locked dependencies with `npm ci`. Configure
your Taiga connection locally, then point your MCP client at `node src/index.js`
with the checkout as its working directory. Supply credentials through your
client's approved secret storage or environment; do not commit them.

### Upstream package: NPX

These commands run upstream packages, not the fork checkout:

```bash
# NPM Registry (official)
npx taiga-mcp-server

# GitHub Package Registry (alternative)
npx @greddy7574/taiga-mcp-server
```

### Upstream package: Global installation
```bash
# From NPM Registry
npm install -g taiga-mcp-server
taiga-mcp

# From GitHub Packages
npm install -g @greddy7574/taiga-mcp-server
```

### Docker deployment
```bash
# Build the image
docker build -t taiga-mcp-server .

# Run with environment file
docker run --rm -i --env-file .env taiga-mcp-server

# Or with environment variables
docker run --rm -i \
  -e TAIGA_API_URL=https://api.taiga.io/api/v1 \
  -e TAIGA_USERNAME=your_username \
  -e TAIGA_PASSWORD=your_password \
  taiga-mcp-server

# Using docker-compose
docker-compose up --build
```

## ⚙️ Configuration

### Claude Desktop Integration

#### NPX Method (Recommended)
Add to your Claude Desktop `config.json`:

```json
{
  "mcpServers": {
    "taiga-mcp": {
      "command": "npx",
      "args": ["taiga-mcp-server"],
      "env": {
        "TAIGA_API_URL": "https://api.taiga.io/api/v1",
        "TAIGA_USERNAME": "your_username",
        "TAIGA_PASSWORD": "your_password"
      }
    }
  }
}
```

#### Docker Method
```json
{
  "mcpServers": {
    "taiga-mcp": {
      "command": "docker",
      "args": [
        "run", 
        "--rm", 
        "-i",
        "-e", "TAIGA_API_URL=https://api.taiga.io/api/v1",
        "-e", "TAIGA_USERNAME=your_username",
        "-e", "TAIGA_PASSWORD=your_password",
        "taiga-mcp-server:latest"
      ]
    }
  }
}
```

#### Docker Compose Method
```json
{
  "mcpServers": {
    "taiga-mcp": {
      "command": "docker-compose",
      "args": [
        "-f", "/path/to/project/docker-compose.yml",
        "run", "--rm", "taiga-mcp-server"
      ],
      "cwd": "/path/to/project"
    }
  }
}
```

### Custom Taiga Instance
For self-hosted Taiga instances:

```json
{
  "env": {
    "TAIGA_API_URL": "https://your-taiga-domain.com/api/v1",
    "TAIGA_USERNAME": "your_username",
    "TAIGA_PASSWORD": "your_password"
  }
}
```

## 🎯 Usage Examples

### Sprint Management
```
🗣️ "Show me all sprints in project MyApp"
📊 Returns: List of sprints with status and dates

🗣️ "Get details for Sprint 5"
🔍 Returns: Complete sprint information including:
   - Basic info (ID, slug, status, order)
   - Timeline (start/end dates, created/modified dates)
   - Metrics (total/closed points, user story count)
   - Team (owner, watchers, available roles)
   - Description and user stories list
   - Full JSON data for programmatic access

🗣️ "Get detailed statistics for Sprint 5"
📈 Returns: Progress stats, completion rates, user stories count

🗣️ "Create a new sprint called 'Q1 Release' from 2024-01-01 to 2024-03-31"
✅ Returns: Created sprint details
```

### Issue Tracking
```
🗣️ "List all issues in project MyApp"
📋 Returns: Issues with sprint assignments and status

🗣️ "Show me issue #123 details"
🔍 Returns: Complete issue info including sprint, assignee, timeline

🗣️ "Update issue 838 status to 'In Progress'"
🔄 Returns: Issue status updated with confirmation

🗣️ "Assign issue 838 to John Doe"
👤 Returns: Issue assigned to team member with details

🗣️ "Add issue 838 to Sprint 1.0.95"
🏃 Returns: Issue moved to sprint with confirmation

🗣️ "Remove issue 838 from sprint"
🏃 Returns: Issue removed from sprint assignment

🗣️ "What issues are in Sprint 3?"
📋 Returns: All issues assigned to that sprint
```

### Project Management
```
🗣️ "Create a high-priority bug issue: 'Login page not working'"
🐛 Returns: Created issue with details

🗣️ "List all user stories in project MyApp"
📝 Returns: User stories with status and assignments

🗣️ "Show me user story #456 details"
🔍 Returns: Complete user story info including project, status, and points

🗣️ "Assign user story 456 to sprint 101"
🏃 Returns: User story assigned to sprint with confirmation

🗣️ "Unassign user story 456 from sprint"
🏃 Returns: User story removed from sprint assignment

🗣️ "Create these 5 issues in batch: Bug1, Bug2, Feature1, Task1, Task2"
🚀 Returns: Batch creation results with individual success/failure status
```

### Batch Operations Examples
```
🗣️ "Batch create these issues in MyApp:
- Bug: Login page broken (High priority)
- Feature: Add search functionality (Medium priority) 
- Task: Update documentation (Low priority)"
📊 Returns: Created 3/3 issues successfully with reference numbers

🗣️ "Batch create user stories:
- User registration flow (5 points)
- Password reset feature (3 points)
- Email notifications (2 points)"
📋 Returns: Created 3/3 user stories with story point assignments
```

### Advanced Query Examples
```
🗣️ "Find all high priority bugs assigned to john: status:open AND priority:high AND assignee:john AND type:bug"
📊 Returns: Filtered list of critical bugs needing attention

🗣️ "Show user stories with 5+ points created this week: points:>=5 AND created:this_week ORDER BY points DESC"
📈 Returns: High-value stories with detailed point breakdown

🗣️ "Search for API-related tasks: subject:contains:\"API\" OR description:contains:\"API\" LIMIT 10"
🔍 Returns: All tasks mentioning API with relevance ranking
```

### Comment System Examples
```
🗣️ "Add comment to issue #123: 'This needs more testing before deployment'"
💬 Returns: Comment added successfully with timestamp and user info

🗣️ "Show me all comments for user story #456"
📝 Returns: Complete comment history with user names and dates

🗣️ "Edit comment #789 to say 'Updated implementation approach'"
✏️ Returns: Comment updated successfully with new content

🗣️ "Delete comment #321"
🗑️ Returns: Comment removed from the discussion thread
```

### File Attachment Examples
```
🗣️ "Upload design.pdf to user story #456 with description 'UI mockup v2'"
📎 Returns: File uploaded successfully with size and metadata

🗣️ "Upload screenshot.png to issue #123 in project MyApp"
📸 Returns: Image file attached with automatic MIME type detection

🗣️ "List all attachments for issue #789"
📂 Returns: Complete attachment list with filenames, sizes, and upload dates

🗣️ "Download attachment #123 to /Downloads/documents/"
⬇️ Returns: File downloaded successfully to specified location

🗣️ "Delete attachment #456"
🗑️ Returns: Attachment removed from the project
```

### File Upload Methods
The system supports two upload methods optimized for different use cases:

**Method 1: File Path (Recommended for Claude Desktop)**
```json
{
  "itemType": "issue",
  "itemId": 123,
  "projectIdentifier": "MyApp",
  "filePath": "design.pdf",
  "description": "UI mockup v2"
}
```

**Method 2: Base64 Data (For programmatic use)**
```json
{
  "itemType": "issue", 
  "itemId": 123,
  "projectIdentifier": "MyApp",
  "fileData": "base64_encoded_file_content",
  "fileName": "design.pdf",
  "mimeType": "application/pdf",
  "description": "UI mockup v2"
}
```

### Epic Management Examples
```
🗣️ "Create epic 'API v2.0 Migration' in project MyApp with description 'Complete API redesign'"
🏛️ Returns: Epic created with ID, color, and project association

🗣️ "List all epics in project MyApp"
📋 Returns: Epic list with progress stats and linked user stories count

🗣️ "Get details for epic #789"
📊 Returns: Epic overview with progress, status, and linked user stories

🗣️ "Link user story #456 to epic #789"
🔗 Returns: Story successfully linked to epic for better organization

🗣️ "Update epic #789 status to 'In Progress' and add tag 'backend'"
✏️ Returns: Epic updated with new status and organizational tags
```

### Wiki Management Examples
```
🗣️ "Create wiki page 'api-documentation' in project MyApp with content about API usage"
📖 Returns: Wiki page created with slug, project association, and content preview

🗣️ "List all wiki pages in project MyApp"
📋 Returns: Complete wiki page list with modification dates and content summaries

🗣️ "Get wiki page 'user-guide' details from project MyApp"
🔍 Returns: Full wiki content, metadata, watchers, and version information

🗣️ "Update wiki page 'installation-guide' with new Docker instructions"
✏️ Returns: Wiki page updated with new content and incremented version

🗣️ "Watch wiki page 'api-documentation' for change notifications"
👁️ Returns: Successfully subscribed to wiki page change notifications

🗣️ "Delete wiki page 'outdated-info' from project MyApp"
🗑️ Returns: Wiki page permanently deleted with confirmation details
```

## 🔧 Available Tools (56 Total)

### 🔐 Authentication (1 tool)
| Tool | Description |
|------|-------------|
| `authenticate` | Authenticate with Taiga API |

### 📁 Project Management (2 tools)
| Tool | Description |
|------|-------------|
| `listProjects` | Get all accessible projects |
| `getProject` | View detailed project information |

### 🏃 Sprint Management (5 tools)
| Tool | Description |
|------|-------------|
| `listMilestones` | List all sprints in a project |
| `getMilestone` | Get complete sprint details including user stories, watchers, owner, timeline, metrics, and full JSON data |
| `getMilestoneStats` | Get sprint progress and statistics |
| `createMilestone` | Create new sprints with dates |
| `getIssuesByMilestone` | View all issues in a sprint |

### 🐛 Issue Management (8 tools)
| Tool | Description |
|------|-------------|
| `listIssues` | List issues with sprint info |
| `getIssue` | Get detailed issue information |
| `createIssue` | Create issues with priorities/types |
| `updateIssueStatus` | Update issue status (e.g., "In Progress", "Done") |
| `addIssueToSprint` | Assign issues to sprints or remove from sprints |
| `assignIssue` | Assign issues to team members or unassign |
| `updateIssue` | Edit selected issue fields and verify the saved record |
| `deleteIssue` | Delete an explicitly confirmed issue and verify its absence |

### 📝 User Story Management (5 tools)
| Tool | Description |
|------|-------------|
| `listUserStories` | View user stories in a project |
| `getUserStory` | Get detailed user story information |
| `createUserStory` | Create new user stories |
| `assignUserStoryToSprint` | Assign a user story to a sprint or unassign it |
| `updateUserStoryStatus` | Change a user story's status |

### ✅ Task Management (9 tools)
| Tool | Description |
|------|-------------|
| `createTask` | Create tasks linked to user stories |
| `createTaskInSprint` | Create and verify a standalone task in a specific open sprint |
| `listTasks` | List tasks for a project, optionally filtered by an internal user story ID |
| `getTask` | Read a task by internal ID |
| `getTaskByRef` | Resolve a visible task reference in a specific project |
| `listTaskStatuses` | List task status IDs for a project |
| `commentAndTransitionTask` | Add an approved comment and transition the task with its expected version |
| `updateTask` | Edit explicitly selected fields and verify them against the saved record |
| `deleteTask` | Delete one explicitly confirmed task and check that it is no longer accessible |

Use `getTaskByRef` for a board reference such as `#17`. Pass the returned
internal `id`, not `17`, to comments or attachment tools. `getIssue` also
displays the issue's internal ID. Attachment lists accept an optional project
identifier and report failure if they cannot retrieve all pages.

For a standalone task, use `createTaskInSprint` with the project,
`milestoneId` and `expectedMilestoneName` from `listMilestones`. It rejects a
closed or mismatched sprint and verifies the newly saved task. The existing
`createTask` still requires a user story. On unconfirmed creation, check
Taiga before retrying instead of creating a duplicate.

For a task transition, use the task's internal ID and version returned by
`getTaskByRef`, plus the project's destination status ID from `listTaskStatuses`.
The tool checks the status and a newly recorded comment after the write. If a
result says the write was not confirmed, verify the task before retrying. Issue
creation rejects unknown explicit metadata and verifies the requested fields
after creation; a readback error may still mean the issue was created.

`updateIssue` and `deleteIssue` use the same identity checks for issues. Supply
the project, `recordId` (internal ID), `expectedRef`, and `expectedVersion` from
the current read. Updates accept `subject`, `description`, `assigned_to`,
`due_date` (`YYYY-MM-DD` or `null`), `status`, and `tags`; issue updates also accept
`priority`, `severity`, and `type`. Use IDs from the same project. Deletion
requires the exact `confirmSubject` plus separate user authorization. The
checked version is a preflight check for deletion, not a server-side
transaction. Never repeat an unconfirmed write until the record is inspected.

### 🚀 Batch Operations (3 tools)
| Tool | Description |
|------|-------------|
| `batchCreateIssues` | Batch create multiple issues (up to 20) |
| `batchCreateUserStories` | Batch create multiple user stories |
| `batchCreateTasks` | Batch create multiple tasks for a user story |

### 🔍 Advanced Search (3 tools)
| Tool | Description |
|------|-------------|
| `advancedSearch` | Execute advanced SQL-like queries |
| `queryHelp` | Get query syntax help and examples |
| `validateQuery` | Validate query syntax before execution |

### 💬 Comment System (4 tools)
| Tool | Description |
|------|-------------|
| `addComment` | Add comments to issues, stories, or tasks |
| `listComments` | View comment history for items |
| `editComment` | Edit existing comments |
| `deleteComment` | Delete comments |

### 📎 File Attachments (4 tools)
| Tool | Description | Key Features |
|------|-------------|--------------|
| `uploadAttachment` | Upload files to issues, stories, or tasks | Dual method support (file path/Base64), smart path resolution |
| `listAttachments` | View attachment list for items | Complete metadata with file sizes and upload dates |
| `downloadAttachment` | Download attachments by ID | Flexible download path management |
| `deleteAttachment` | Delete attachments | Safe deletion with confirmation |

Deletion works for `task`, `issue` and `user_story`. Resolve the owner to its
internal ID and obtain the attachment ID and exact filename from the listing.
Pass `itemType`, `projectIdentifier`, `itemId`, `attachmentId` and the approved
`confirmName`. The tool verifies the project, owner and exact attachment,
deletes once, and checks that it no longer exists. ID-only deletion is no
longer accepted. Do not retry an unconfirmed deletion before checking Taiga.

### 🏛️ Epic Management (6 tools)
| Tool | Description |
|------|-------------|
| `createEpic` | Create large-scale Epic features |
| `listEpics` | List all Epics in a project |
| `getEpic` | Get Epic details and progress stats |
| `updateEpic` | Update Epic information and status |
| `linkStoryToEpic` | Link User Stories to Epics |
| `unlinkStoryFromEpic` | Remove Story-Epic associations |

### 📖 Wiki Management (6 tools)
| Tool | Description |
|------|-------------|
| `createWikiPage` | Create project Wiki pages with Markdown support |
| `listWikiPages` | List all Wiki pages in a project |
| `getWikiPage` | Get Wiki page details by ID or slug |
| `updateWikiPage` | Update Wiki page content and settings |
| `deleteWikiPage` | Delete Wiki pages (irreversible) |
| `watchWikiPage` | Watch/unwatch Wiki pages for notifications |

### Protected attachments

Use `downloadAttachment` with the internal attachment ID and its `itemType`
(`task`, `issue`, or `user_story`; the default is `issue`). The Taiga API
authenticates access to the metadata. The file request uses only the temporary
signed URL, never the API bearer or cookies, and does not follow redirects.

By default only the API's HTTPS origin is accepted. To allow Taiga Cloud's
separate media server, configure `TAIGA_MEDIA_ORIGINS` with the exact origin
`https://media-protected.taiga.io` after authorizing that destination. Separate
multiple exact origins with commas; wildcards are not supported. Signed URLs
should never be copied into logs, reports, or prompts.

Downloads are limited to 20 MiB. Files are saved without overwriting under
`TAIGA_DOWNLOAD_ROOT` (an existing directory; default: the process working
directory). An optional `downloadPath` names a destination or existing folder
within that root. A failed transfer leaves no partial destination file.

## Local QA checks

After installing locked dependencies, run the simulated QA and local MCP smoke
tests in a checkout without a `.env` file. These do not require Taiga access:

```sh
node --test test/*Offline.test.js
```

Paginated lists report a failure rather than silently return partial results when a
later page fails or the page limit is reached.

## 🚀 Why Choose Taiga MCP Server?

- **🔥 Zero Setup**: Works immediately with npx
- **🧠 AI-Native**: Built specifically for conversational project management
- **🔗 Complete Integration**: Full Taiga API coverage with 39 tools
- **📊 Rich Data**: Detailed progress tracking and statistics
- **🎯 Sprint-Focused**: Advanced sprint-issue relationship tracking  
- **🛡️ Secure**: Environment-based credential management
- **🚀 Batch Operations**: Efficient bulk operations for large projects
- **💬 Team Collaboration**: Complete comment system for enhanced communication  
- **📎 File Management**: Dual upload methods (file path/Base64) with Claude Desktop optimization
- **🏛️ Enterprise-Ready**: Epic management for large-scale project organization
- **📖 Knowledge Management**: Complete Wiki system for project documentation
- **🔍 Advanced Search**: SQL-like query syntax for complex data filtering

## 🙏 Acknowledgments

This fork is based on
[`greddy7574/taigaMcpServer`](https://github.com/greddy7574/taigaMcpServer).
The upstream project credits [adriapedralbes/mcpTAIGA](https://github.com/adriapedralbes/mcpTAIGA)
as its inspiration. See [LICENSE](LICENSE) for the original copyright,
permission, and attribution notices and this fork's attribution.

### Key Enhancements
From the original basic concept, this version expanded to include:

- **Complete Architectural Redesign**: Professional modular tool system (v1.5.0+)
- **33 MCP Tools**: From basic functionality to enterprise-grade project management
- **Advanced Sprint Management**: Complete milestone tracking with detailed statistics
- **Enhanced Issue Management**: Full issue lifecycle with sprint associations  
- **Batch Operations**: Efficient bulk creation for large-scale projects (v1.6.0)
- **Advanced Query System**: SQL-like syntax for complex data filtering (v1.6.1)
- **Team Collaboration**: Complete comment system for enhanced communication (v1.7.0)
- **File Management**: Full attachment lifecycle with multi-format support (v1.7.1)
- **Epic Management**: Enterprise-grade large-scale project organization (v1.8.0)
- **Professional Code Quality**: Error handling, formatting, comprehensive testing
- **Comprehensive Documentation**: Professional guides and examples in 3 languages
- **Automated CI/CD**: Dual registry publishing with complete automation

**Original concept**: Basic Taiga MCP connectivity  
**This implementation**: Full-featured Taiga project management suite with entirely new architecture

This reimplementation acknowledges the foundational concept while showcasing the collaborative potential of AI-assisted software development.

## 📚 Documentation

**Complete documentation is available on our [GitHub Wiki](https://github.com/greddy7574/taigaMcpServer/wiki) 📖**

### 🌐 Multi-Language Support

Our documentation is available in three languages:

- **🇺🇸 [English](https://github.com/greddy7574/taigaMcpServer/wiki/Home.en)** - Complete English documentation
- **🇨🇳 [简体中文](https://github.com/greddy7574/taigaMcpServer/wiki/Home.zh-CN)** - 完整的简体中文文档
- **🇹🇼 [繁體中文](https://github.com/greddy7574/taigaMcpServer/wiki/Home.zh-TW)** - 完整的繁體中文文件

### 🎯 Quick Navigation

| Section | English                                                                               | 简体中文                                                                              | 繁體中文                                                                            |
|---------|---------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|---------------------------------------------------------------------------------|
| **Getting Started** | [Installation Guide](https://github.com/greddy7574/taigaMcpServer/wiki/Installation.en) | [安装指南](https://github.com/greddy7574/taigaMcpServer/wiki/Installation.zh-CN)      | [安裝指南](https://github.com/greddy7574/taigaMcpServer/wiki/Installation.zh-TW)    |
| **API Reference** | [API Reference](https://github.com/greddy7574/taigaMcpServer/wiki/API-Reference.en)   | [API 参考](https://github.com/greddy7574/taigaMcpServer/wiki/API-Reference.zh-CN)   | [API 參考](https://github.com/greddy7574/taigaMcpServer/wiki/API-Reference.zh-TW) |
| **Architecture** | [Architecture](https://github.com/greddy7574/taigaMcpServer/wiki/ARCHITECTURE.en)   | [架构概览](https://github.com/greddy7574/taigaMcpServer/wiki/ARCHITECTURE.zh-CN) | [架構概覽](https://github.com/greddy7574/taigaMcpServer/wiki/ARCHITECTURE.zh-TW)    |
| **CI/CD Guide** | [CI/CD Guide](https://github.com/greddy7574/taigaMcpServer/wiki/CICD.en)            | [CI/CD 指南](https://github.com/greddy7574/taigaMcpServer/wiki/CICD.zh-CN)          | [CI/CD 指南](https://github.com/greddy7574/taigaMcpServer/wiki/CICD.zh-TW)        |

### 👩‍💻 Developer Resources

| Topic | English                                                                             | 简体中文                                                                       | 繁體中文                                                                       |
|-------|-------------------------------------------------------------------------------------|----------------------------------------------------------------------------|----------------------------------------------------------------------------|
| **Design Document** | [Design](https://github.com/greddy7574/taigaMcpServer/wiki/DESIGN.en)               | [设计文档](https://github.com/greddy7574/taigaMcpServer/wiki/DESIGN.zh-CN)     | [設計文件](https://github.com/greddy7574/taigaMcpServer/wiki/DESIGN.zh-TW)     |
| **First Steps** | [First Steps](https://github.com/greddy7574/taigaMcpServer/wiki/First-Steps.en)     | [第一步](https://github.com/greddy7574/taigaMcpServer/wiki/First-Steps.zh-CN) | [第一步](https://github.com/greddy7574/taigaMcpServer/wiki/First-Steps.zh-TW) |
| **Configuration** | [Configuration](https://github.com/greddy7574/taigaMcpServer/wiki/Configuration.en) | [配置说明](https://github.com/greddy7574/taigaMcpServer/wiki/Configuration.zh-CN)   | [設定說明](https://github.com/greddy7574/taigaMcpServer/wiki/Configuration.zh-TW)   |

> 💡 **Tip**: The Wiki provides better search, navigation, and mobile experience!

## 🚀 Automated Publishing

This project features a fully automated CI/CD pipeline:

```bash
npm version patch              # Create new version
git push origin main --tags    # Trigger automated publishing
```

**Automated Flow**: Tests → NPM Publish → GitHub Packages → Release Creation  
**Dual Registry Support**: Available on both NPM and GitHub Package Registry  
**Full Documentation**: See [CI/CD Guide](https://github.com/greddy7574/taigaMcpServer/wiki/CICD.en) for complete setup

## 🤝 Contributing

For changes specific to this fork, see
[`Ojachi/taigaMcpServer`](https://github.com/Ojachi/taigaMcpServer).

## 📄 License

Distributed under the [ISC License](LICENSE), retaining the upstream notices.

---

**Enhanced with ❤️ for agile teams using Taiga project management**
