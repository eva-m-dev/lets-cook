import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { runOllamaMcpAgent } from "./ollamaMcpAgent";

describe("Ollama MCP agent", () => {
  it("uses a real MCP server and passes tool results back to the model", async () => {
    const client = new Client({ name: "test-client", version: "1.0" });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", resolve("server/src/localMcpServer.ts")],
    });
    const fetcher = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        message: { role: "assistant", content: "", tool_calls: [{
          function: { name: "search_recipes", arguments: { ingredients: ["chickpeas"], dietaryPreferences: [] } },
        }] },
      })))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        message: { role: "assistant", content: "Try a chickpea bowl." },
      })));
    try {
      await client.connect(transport);
      const answer = await runOllamaMcpAgent(client, "Find chickpea recipes", {
        baseUrl: "http://localhost:11434",
        model: "test",
        fetcher,
      });
      expect(answer).toBe("Try a chickpea bowl.");
      const secondRequest = JSON.parse(String(fetcher.mock.calls[1][1].body));
      expect(secondRequest.messages).toEqual(expect.arrayContaining([
        expect.objectContaining({ role: "tool", tool_name: "search_recipes", content: expect.stringContaining("lemony-chickpea-bowl") }),
      ]));
    } finally {
      await client.close();
    }
  });
});
