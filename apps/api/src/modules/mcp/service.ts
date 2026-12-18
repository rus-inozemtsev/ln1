import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import { internalUser } from "@/lib/internal-user";
import { api as restApi } from "@/modules";

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** Runs a REST route in-process as `userId` and turns its response into a tool result. */
async function callApi(
  userId: string,
  method: Method,
  path: string,
  body?: unknown
) {
  const request = new Request(`http://internal${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  internalUser.set(request, { id: userId });
  const response = await restApi.handle(request);
  const text = await response.text();
  return {
    content: [
      {
        type: "text" as const,
        text: response.ok ? text : `${response.status}: ${text}`,
      },
    ],
    isError: !response.ok,
  };
}

const organizationId = z.string().describe("Organization id");
const teamId = z.string().describe("Team id");
const taskId = z.string().describe("Task id");
const projectId = z.string().describe("Project id");
const space = z
  .string()
  .describe(
    'Whose documents: an organization id (its shared ones), "team-<teamId>" (a team\'s) or "personal" (your own)'
  );
const folderId = z.string().describe("Folder id");
const documentId = z.string().describe("Document id");
const projectBody = {
  title: z.string().min(1),
  teamIds: z
    .array(z.string())
    .min(1)
    .describe("Ids of the organization teams working on the project"),
};

export abstract class McpService {
  /** An MCP server whose tools call the REST routes as `userId`. */
  static createServer(userId: string) {
    const server = new McpServer({ name: "ln1", version: "1.0.0" });
    const api = (method: Method, path: string, body?: unknown) =>
      callApi(userId, method, path, body);

    server.registerTool(
      "list_organizations",
      { description: "List the user's organizations" },
      () => api("GET", "/organization")
    );
    server.registerTool(
      "get_organization",
      {
        description: "Get an organization with its teams",
        inputSchema: z.object({ organizationId }),
      },
      (a) => api("GET", `/organization/${a.organizationId}`)
    );
    server.registerTool(
      "list_members",
      {
        description:
          "List an organization's members (userId, name, email, role)",
        inputSchema: z.object({ organizationId }),
      },
      (a) => api("GET", `/organization/${a.organizationId}/membership`)
    );
    server.registerTool(
      "list_projects",
      {
        description:
          "List an organization's projects with their lead and teams",
        inputSchema: z.object({ organizationId }),
      },
      (a) => api("GET", `/organization/${a.organizationId}/project`)
    );
    server.registerTool(
      "get_project",
      {
        description: "Get a project with its lead, teams and tasks",
        inputSchema: z.object({ organizationId, projectId }),
      },
      (a) =>
        api("GET", `/organization/${a.organizationId}/project/${a.projectId}`)
    );
    server.registerTool(
      "create_project",
      {
        description: "Create a project in an organization",
        inputSchema: z.object({
          organizationId,
          ...projectBody,
          leadId: z
            .string()
            .nullable()
            .optional()
            .describe(
              "Member userId from list_members; defaults to you, null = no lead"
            ),
        }),
      },
      ({ organizationId: w, ...body }) =>
        api("POST", `/organization/${w}/project`, body)
    );
    server.registerTool(
      "update_project",
      {
        description:
          "Update a project. Only the fields given change; leadId null clears the lead. Tasks of teams taken off the project leave it.",
        inputSchema: z.object({
          organizationId,
          projectId,
          title: projectBody.title.optional(),
          teamIds: projectBody.teamIds.optional(),
          leadId: z
            .string()
            .nullable()
            .optional()
            .describe("Member userId from list_members; null = no lead"),
        }),
      },
      ({ organizationId: w, projectId: p, ...body }) =>
        api("PATCH", `/organization/${w}/project/${p}`, body)
    );
    server.registerTool(
      "create_team",
      {
        description:
          "Create a team in an organization; it starts with the default statuses",
        inputSchema: z.object({ organizationId, title: z.string().min(1) }),
      },
      ({ organizationId: w, ...body }) =>
        api("POST", `/organization/${w}/team`, body)
    );
    server.registerTool(
      "update_team",
      {
        description:
          "Update a team's title or description. Only the fields given change; an empty description clears it.",
        inputSchema: z.object({
          organizationId,
          teamId,
          title: z.string().min(1).optional(),
          description: z.string().optional(),
        }),
      },
      ({ organizationId: w, teamId: t, ...body }) =>
        api("PATCH", `/organization/${w}/team/${t}`, body)
    );
    server.registerTool(
      "delete_team",
      {
        description:
          "Delete a team for good, with its tasks, statuses, documents and folders. Confirm with the user first: it cannot be undone.",
        inputSchema: z.object({ organizationId, teamId }),
        annotations: { destructiveHint: true },
      },
      (a) => api("DELETE", `/organization/${a.organizationId}/team/${a.teamId}`)
    );
    server.registerTool(
      "list_tasks",
      {
        description: "Get a team with its statuses and tasks",
        inputSchema: z.object({ organizationId, teamId }),
      },
      (a) => api("GET", `/organization/${a.organizationId}/team/${a.teamId}`)
    );
    server.registerTool(
      "get_task",
      {
        description: "Get a task",
        inputSchema: z.object({ organizationId, teamId, taskId }),
      },
      (a) =>
        api(
          "GET",
          `/organization/${a.organizationId}/team/${a.teamId}/task/${a.taskId}`
        )
    );
    server.registerTool(
      "create_task",
      {
        description: "Create a task in a team",
        inputSchema: z.object({
          organizationId,
          teamId,
          title: z.string().min(1),
          description: z.string().optional(),
          assigneeId: z
            .string()
            .nullable()
            .optional()
            .describe(
              "Member userId from list_members; defaults to you, null = unassigned"
            ),
          projectId: z
            .string()
            .nullable()
            .optional()
            .describe(
              "Project id from list_projects; it must include the team"
            ),
          statusId: z
            .string()
            .nullable()
            .optional()
            .describe("Status id from list_statuses; defaults to no status"),
        }),
      },
      ({ organizationId: w, teamId: t, ...body }) =>
        api("POST", `/organization/${w}/team/${t}/task`, body)
    );
    server.registerTool(
      "update_task",
      {
        description:
          "Update a task. Only the fields given change; null (or empty text) clears a field. When closing a task, fill deadEnds and findings if there is something to say.",
        inputSchema: z.object({
          organizationId,
          teamId,
          taskId,
          title: z.string().min(1).optional(),
          description: z.string().optional(),
          statusId: z
            .string()
            .nullable()
            .optional()
            .describe("Status id from list_statuses"),
          assigneeId: z
            .string()
            .nullable()
            .optional()
            .describe("Member userId from list_members"),
          projectId: z
            .string()
            .nullable()
            .optional()
            .describe(
              "Project id from list_projects; it must include the team"
            ),
          deadEnds: z
            .string()
            .optional()
            .describe(
              "Markdown: approaches tried that did not work, and why each failed"
            ),
          findings: z
            .string()
            .optional()
            .describe(
              "Markdown: non-obvious facts learned that would help a future task"
            ),
        }),
      },
      ({ organizationId: w, teamId: t, taskId: i, ...body }) =>
        api("PATCH", `/organization/${w}/team/${t}/task/${i}`, body)
    );
    server.registerTool(
      "search_tasks",
      {
        description:
          "Full-text search over the titles, descriptions, dead ends and findings of an organization's team tasks, best match first, at most 20. Search before starting a task, to reuse what earlier tasks learned. It is plain word matching, not semantic: a task is found only if it uses the same words (in any form). Search the way you would grep: run several queries with synonyms, both Russian and English terms, library, module and error names, and join alternatives with or.",
        inputSchema: z.object({
          organizationId,
          q: z
            .string()
            .min(1)
            .describe(
              'Words that must all appear; "quoted phrase", a or b, -excluded. Russian and English words match their other forms, e.g. migration or миграция'
            ),
        }),
      },
      (a) =>
        api(
          "GET",
          `/organization/${a.organizationId}/task/search?q=${encodeURIComponent(a.q)}`
        )
    );
    server.registerTool(
      "list_statuses",
      {
        description: "List a team's task statuses",
        inputSchema: z.object({ organizationId, teamId }),
      },
      (a) =>
        api("GET", `/organization/${a.organizationId}/team/${a.teamId}/status`)
    );
    server.registerTool(
      "list_comments",
      {
        description: "List a task's comments, oldest first",
        inputSchema: z.object({ organizationId, teamId, taskId }),
      },
      (a) =>
        api(
          "GET",
          `/organization/${a.organizationId}/team/${a.teamId}/task/${a.taskId}/comment`
        )
    );
    server.registerTool(
      "create_comment",
      {
        description: "Add a comment to a task",
        inputSchema: z.object({
          organizationId,
          teamId,
          taskId,
          body: z.string().min(1),
        }),
      },
      ({ organizationId: w, teamId: t, taskId: i, ...body }) =>
        api("POST", `/organization/${w}/team/${t}/task/${i}/comment`, body)
    );
    server.registerTool(
      "list_folder",
      {
        description:
          "List a folder's subfolders and documents, with the path from the top; no folderId = the top level",
        inputSchema: z.object({ space, folderId: folderId.optional() }),
      },
      (a) =>
        api(
          "GET",
          `/drive/${a.space}/folder${a.folderId ? `/${a.folderId}` : ""}`
        )
    );
    server.registerTool(
      "create_folder",
      {
        description: "Create a folder",
        inputSchema: z.object({
          space,
          title: z.string().min(1),
          parentId: z
            .string()
            .nullable()
            .optional()
            .describe("Parent folder id; none = the top level"),
        }),
      },
      ({ space: s, ...body }) => api("POST", `/drive/${s}/folder`, body)
    );
    server.registerTool(
      "rename_folder",
      {
        description: "Rename a folder",
        inputSchema: z.object({ space, folderId, title: z.string().min(1) }),
      },
      ({ space: s, folderId: f, ...body }) =>
        api("PATCH", `/drive/${s}/folder/${f}`, body)
    );
    server.registerTool(
      "delete_folder",
      {
        description:
          "Delete a folder with all its subfolders and documents. Confirm with the user first: it cannot be undone.",
        inputSchema: z.object({ space, folderId }),
        annotations: { destructiveHint: true },
      },
      (a) => api("DELETE", `/drive/${a.space}/folder/${a.folderId}`)
    );
    server.registerTool(
      "get_document",
      {
        description: "Get a document with its Markdown content",
        inputSchema: z.object({ space, documentId }),
      },
      (a) => api("GET", `/drive/${a.space}/document/${a.documentId}`)
    );
    server.registerTool(
      "create_document",
      {
        description: "Create a document, optionally with Markdown content",
        inputSchema: z.object({
          space,
          title: z.string().min(1),
          content: z.string().optional().describe("Markdown"),
          folderId: z
            .string()
            .nullable()
            .optional()
            .describe("Folder id; none = the top level"),
        }),
      },
      async ({ space: s, content, ...body }) => {
        // The create route takes no content: create, then write it.
        const created = await api("POST", `/drive/${s}/document`, body);
        const text = created.content[0]?.text;
        if (created.isError || !content || !text) {
          return created;
        }
        const { id } = JSON.parse(text) as { id: string };
        return api("PATCH", `/drive/${s}/document/${id}`, { content });
      }
    );
    server.registerTool(
      "update_document",
      {
        description:
          "Update a document. Only the fields given change; content replaces the whole Markdown, empty clears it.",
        inputSchema: z.object({
          space,
          documentId,
          title: z.string().min(1).optional(),
          content: z.string().optional().describe("Markdown"),
        }),
      },
      ({ space: s, documentId: d, ...body }) =>
        api("PATCH", `/drive/${s}/document/${d}`, body)
    );
    server.registerTool(
      "delete_document",
      {
        description:
          "Delete a document. Confirm with the user first: it cannot be undone.",
        inputSchema: z.object({ space, documentId }),
        annotations: { destructiveHint: true },
      },
      (a) => api("DELETE", `/drive/${a.space}/document/${a.documentId}`)
    );
    return server;
  }
}
