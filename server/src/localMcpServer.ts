import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod/v4";
import { searchRecipes } from "./recipes/recipeService";

const server = new McpServer({ name: "lets-cook-local", version: "1.0.0" });

server.registerTool(
  "search_recipes",
  {
    description: "Search the local demonstration recipe catalog by pantry ingredients and dietary preferences.",
    inputSchema: z.object({
      ingredients: z.array(z.string().trim().min(1).max(100)).min(1).max(50),
      dietaryPreferences: z.array(z.enum(["Vegetarian", "Vegan", "Gluten-free", "Dairy-free"])).max(4),
    }),
  },
  async (input) => ({
    content: [{ type: "text", text: JSON.stringify(searchRecipes(input)) }],
  }),
);

server.connect(new StdioServerTransport()).catch((error: unknown) => {
  process.stderr.write(`Local MCP server failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
