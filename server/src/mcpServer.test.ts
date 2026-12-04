import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("standalone MCP server", () => {
  it("remains available to external MCP hosts", async () => {
    const client = new Client({ name: "stdio-integration-test", version: "1.0" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", resolve("server/src/mcpServer.ts")],
    });
    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name)).toEqual(["search_recipes", "find_substitutions"]);
    } finally {
      await client.close();
    }
  });
});
