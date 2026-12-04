import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { fileURLToPath } from "node:url";
import { runOllamaMcpAgent } from "./ollamaMcpAgent";

async function main() {
  const prompt = process.argv.slice(2).join(" ").trim();
  if (!prompt) throw new Error('Provide a request, for example: npm run mcp:ollama -- "Find recipes with chickpeas and spinach"');

  const client = new Client({ name: "lets-cook-ollama-agent", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["--import", "tsx", fileURLToPath(new URL("./localMcpServer.ts", import.meta.url))],
  });
  try {
    await client.connect(transport);
    const answer = await runOllamaMcpAgent(client, prompt, {
      baseUrl: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
      model: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
    });
    process.stdout.write(`${answer}\n`);
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Ollama MCP agent failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
