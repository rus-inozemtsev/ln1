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

const workspaceId = z.string().describe("Workspace id");
const teamId = z.string().describe("Team id");
const issueId = z.string().describe("Issue id");
const projectId = z.string().describe("Project id");
const space = z
  .string()
  .describe(
    'Whose documents: a workspace id (its shared ones), "team-<teamId>" (a team\'s) or "personal" (your own)'
  );
const folderId = z.string().describe("Folder id");
const documentId = z.string().describe("Document id");
const projectBody = {
  title: z.string().min(1),
  teamIds: z
    .array(z.string())
    .min(1)
    .describe("Ids of the workspace teams working on the project"),
};

export abstract class McpService {
  /** An MCP server whose tools call the REST routes as `userId`. */
  static createServer(userId: string) {
    const server = new McpServer({ name: "ln1", version: "1.0.0" });
    const api = (method: Method, path: string, body?: unknown) =>
      callApi(userId, method, path, body);

    server.registerTool(
      "list_workspaces",
      { description: "List the user's workspaces" },
      () => api("GET", "/workspace")
    );
    server.registerTool(
      "get_workspace",
      {
        description: "Get a workspace with its teams",
        inputSchema: z.object({ workspaceId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}`)
    );
    server.registerTool(
      "list_members",
      {
        description: "List a workspace's members (userId, name, email, role)",
        inputSchema: z.object({ workspaceId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}/membership`)
    );
    server.registerTool(
      "list_projects",
      {
        description: "List a workspace's projects with their lead and teams",
        inputSchema: z.object({ workspaceId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}/project`)
    );
    server.registerTool(
      "get_project",
      {
        description: "Get a project with its lead, teams and issues",
        inputSchema: z.object({ workspaceId, projectId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}/project/${a.projectId}`)
    );
    server.registerTool(
      "create_project",
      {
        description: "Create a project in a workspace",
        inputSchema: z.object({
          workspaceId,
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
      ({ workspaceId: w, ...body }) =>
        api("POST", `/workspace/${w}/project`, body)
    );
    server.registerTool(
      "update_project",
      {
        description:
          "Update a project. Only the fields given change; leadId null clears the lead. Issues of teams taken off the project leave it.",
        inputSchema: z.object({
          workspaceId,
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
      ({ workspaceId: w, projectId: p, ...body }) =>
        api("PATCH", `/workspace/${w}/project/${p}`, body)
    );
    server.registerTool(
      "create_team",
      {
        description:
          "Create a team in a workspace; it starts with the default statuses",
        inputSchema: z.object({ workspaceId, title: z.string().min(1) }),
      },
      ({ workspaceId: w, ...body }) => api("POST", `/workspace/${w}/team`, body)
    );
    server.registerTool(
      "update_team",
      {
        description:
          "Update a team's title or description. Only the fields given change; an empty description clears it.",
        inputSchema: z.object({
          workspaceId,
          teamId,
          title: z.string().min(1).optional(),
          description: z.string().optional(),
        }),
      },
      ({ workspaceId: w, teamId: t, ...body }) =>
        api("PATCH", `/workspace/${w}/team/${t}`, body)
    );
    server.registerTool(
      "delete_team",
      {
        description:
          "Delete a team for good, with its issues, statuses, documents and folders. Confirm with the user first: it cannot be undone.",
        inputSchema: z.object({ workspaceId, teamId }),
        annotations: { destructiveHint: true },
      },
      (a) => api("DELETE", `/workspace/${a.workspaceId}/team/${a.teamId}`)
    );
    server.registerTool(
      "list_issues",
      {
        description: "Get a team with its statuses and issues",
        inputSchema: z.object({ workspaceId, teamId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}`)
    );
    server.registerTool(
      "get_issue",
      {
        description: "Get an issue",
        inputSchema: z.object({ workspaceId, teamId, issueId }),
      },
      (a) =>
        api(
          "GET",
          `/workspace/${a.workspaceId}/team/${a.teamId}/issue/${a.issueId}`
        )
    );
    server.registerTool(
      "create_issue",
      {
        description: "Create an issue in a team",
        inputSchema: z.object({
          workspaceId,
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
      ({ workspaceId: w, teamId: t, ...body }) =>
        api("POST", `/workspace/${w}/team/${t}/issue`, body)
    );
    server.registerTool(
      "update_issue",
      {
        description:
          "Update an issue. Only the fields given change; null (or an empty description) clears a field.",
        inputSchema: z.object({
          workspaceId,
          teamId,
          issueId,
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
        }),
      },
      ({ workspaceId: w, teamId: t, issueId: i, ...body }) =>
        api("PATCH", `/workspace/${w}/team/${t}/issue/${i}`, body)
    );
    server.registerTool(
      "list_statuses",
      {
        description: "List a team's issue statuses",
        inputSchema: z.object({ workspaceId, teamId }),
      },
      (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}/status`)
    );
    server.registerTool(
      "list_comments",
      {
        description: "List an issue's comments, oldest first",
        inputSchema: z.object({ workspaceId, teamId, issueId }),
      },
      (a) =>
        api(
          "GET",
          `/workspace/${a.workspaceId}/team/${a.teamId}/issue/${a.issueId}/comment`
        )
    );
    server.registerTool(
      "create_comment",
      {
        description: "Add a comment to an issue",
        inputSchema: z.object({
          workspaceId,
          teamId,
          issueId,
          body: z.string().min(1),
        }),
      },
      ({ workspaceId: w, teamId: t, issueId: i, ...body }) =>
        api("POST", `/workspace/${w}/team/${t}/issue/${i}/comment`, body)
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
