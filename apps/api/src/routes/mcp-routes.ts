import { Elysia } from "elysia";
import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { internalUser } from "@/lib/internal-user";
import { workspaceRoutes } from "@/routes/workspace-routes";

type Method = "GET" | "POST" | "PATCH";

/** Runs a REST route in-process as `userId` and turns its response into a tool result. */
async function callApi(userId: string, method: Method, path: string, body?: unknown) {
  const request = new Request(`http://internal${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  internalUser.set(request, { id: userId });
  const response = await workspaceRoutes.handle(request);
  const text = await response.text();
  return {
    content: [{ type: "text" as const, text: response.ok ? text : `${response.status}: ${text}` }],
    isError: !response.ok,
  };
}

const workspaceId = z.string().describe("Workspace id");
const teamId = z.string().describe("Team id");
const issueId = z.string().describe("Issue id");
const projectId = z.string().describe("Project id");
const projectBody = {
  title: z.string().min(1),
  teamIds: z.array(z.string()).min(1).describe("Ids of the workspace teams working on the project"),
};

function createServer(userId: string) {
  const server = new McpServer({ name: "ln1", version: "1.0.0" });
  const api = (method: Method, path: string, body?: unknown) =>
    callApi(userId, method, path, body);

  server.registerTool(
    "list_workspaces",
    { description: "List the user's workspaces" },
    () => api("GET", "/workspace"),
  );
  server.registerTool(
    "get_workspace",
    { description: "Get a workspace with its teams", inputSchema: z.object({ workspaceId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}`),
  );
  server.registerTool(
    "list_members",
    { description: "List a workspace's members (userId, name, email, role)", inputSchema: z.object({ workspaceId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/membership`),
  );
  server.registerTool(
    "list_projects",
    { description: "List a workspace's projects with their lead and teams", inputSchema: z.object({ workspaceId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/project`),
  );
  server.registerTool(
    "get_project",
    { description: "Get a project with its lead, teams and issues", inputSchema: z.object({ workspaceId, projectId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/project/${a.projectId}`),
  );
  server.registerTool(
    "create_project",
    {
      description: "Create a project in a workspace",
      inputSchema: z.object({
        workspaceId,
        ...projectBody,
        leadId: z.string().nullable().optional().describe("Member userId from list_members; defaults to you, null = no lead"),
      }),
    },
    ({ workspaceId, ...body }) => api("POST", `/workspace/${workspaceId}/project`, body),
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
        leadId: z.string().nullable().optional().describe("Member userId from list_members; null = no lead"),
      }),
    },
    ({ workspaceId, projectId, ...body }) => api("PATCH", `/workspace/${workspaceId}/project/${projectId}`, body),
  );
  server.registerTool(
    "list_issues",
    { description: "Get a team with its issues", inputSchema: z.object({ workspaceId, teamId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}`),
  );
  server.registerTool(
    "get_issue",
    { description: "Get an issue", inputSchema: z.object({ workspaceId, teamId, issueId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}/issue/${a.issueId}`),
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
          .describe("Member userId from list_members; defaults to you, null = unassigned"),
        projectId: z.string().nullable().optional().describe("Project id from list_projects; it must include the team"),
        statusId: z.string().nullable().optional().describe("Status id from list_statuses; defaults to no status"),
      }),
    },
    ({ workspaceId, teamId, ...body }) =>
      api("POST", `/workspace/${workspaceId}/team/${teamId}/issue`, body),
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
        statusId: z.string().nullable().optional().describe("Status id from list_statuses"),
        assigneeId: z.string().nullable().optional().describe("Member userId from list_members"),
        projectId: z.string().nullable().optional().describe("Project id from list_projects; it must include the team"),
      }),
    },
    ({ workspaceId, teamId, issueId, ...body }) =>
      api("PATCH", `/workspace/${workspaceId}/team/${teamId}/issue/${issueId}`, body),
  );
  server.registerTool(
    "list_statuses",
    { description: "List a team's issue statuses", inputSchema: z.object({ workspaceId, teamId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}/status`),
  );
  server.registerTool(
    "list_comments",
    { description: "List an issue's comments, oldest first", inputSchema: z.object({ workspaceId, teamId, issueId }) },
    (a) => api("GET", `/workspace/${a.workspaceId}/team/${a.teamId}/issue/${a.issueId}/comment`),
  );
  server.registerTool(
    "create_comment",
    {
      description: "Add a comment to an issue",
      inputSchema: z.object({ workspaceId, teamId, issueId, body: z.string().min(1) }),
    },
    ({ workspaceId, teamId, issueId, ...body }) =>
      api("POST", `/workspace/${workspaceId}/team/${teamId}/issue/${issueId}/comment`, body),
  );
  return server;
}

const handler = requireMcpAuth(
  auth,
  (request, claims) => {
    const userId = claims.sub;
    if (!userId) return new Response("Token has no subject", { status: 403 });
    return createMcpHandler(() => createServer(userId)).fetch(request);
  },
  { resource: env.mcpUrl },
);

/** MCP endpoint over Streamable HTTP, authorized by OAuth access tokens from Better Auth. */
export const mcpRoutes = new Elysia().all("/mcp", ({ request }) => handler(request), {
  parse: "none",
});
