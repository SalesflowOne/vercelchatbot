import "server-only";

import { createMCPClient, type MCPClient } from "@ai-sdk/mcp";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { getPipedreamMcpHeaders } from "./client";

const MCP_SERVER_URL =
  process.env.MCP_SERVER ?? "https://remote.mcp.pipedream.net";

export type PipedreamMcpSession = {
  client: MCPClient;
  tools: Awaited<ReturnType<MCPClient["tools"]>>;
};

export async function createPipedreamMcpSession({
  userId,
  chatId,
}: {
  userId: string;
  chatId: string;
}): Promise<PipedreamMcpSession> {
  const headers = await getPipedreamMcpHeaders(userId);

  const transport = new StreamableHTTPClientTransport(
    new URL(`${MCP_SERVER_URL}/v3`),
    {
      requestInit: {
        headers: {
          ...headers,
          "x-pd-mcp-chat-id": chatId,
        },
      } as RequestInit,
    }
  );

  const client = await createMCPClient({ transport });
  const tools = await client.tools();

  return { client, tools };
}
