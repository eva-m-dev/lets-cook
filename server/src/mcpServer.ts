import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod/v4";
import { AwsRecipeApi } from "../../src/services/api/aws/AwsRecipeApi.ts";
import { BedrockAiProvider } from "./bedrock/BedrockAiProvider";
import { setBackendAccessTokenProvider } from "../../src/services/api/aws/backendClient.ts";

if (process.env.PANTRYPILOT_ACCESS_TOKEN) {
  const token = process.env.PANTRYPILOT_ACCESS_TOKEN;
  setBackendAccessTokenProvider(async () => token);
}

const recipeApi = new AwsRecipeApi(process.env.PANTRYPILOT_API_BASE_URL ?? "");
const bedrock = new BedrockAiProvider();
const dietaryPreference = z.enum([
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
]);
const server = new McpServer({
  name: "pantrypilot-recipes",
  version: "1.0.0",
});

server.registerTool(
  "search_recipes",
  {
    description:
      "Search the configured PantryPilot recipe API and rank recipes for pantry ingredients and dietary preferences.",
    inputSchema: z.object({
      ingredients: z.array(z.string().min(1)).max(100),
      dietaryPreferences: z.array(dietaryPreference).default([]),
    }),
  },
  async (input) => {
    const result = await recipeApi.searchRecipes(input);
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
    };
  },
);

server.registerTool(
  "find_substitutions",
  {
    description:
      "Use Amazon Bedrock to suggest recipe ingredient substitutions that respect dietary preferences.",
    inputSchema: z.object({
      recipeId: z.string().min(1),
      dietaryPreferences: z.array(dietaryPreference).default([]),
    }),
  },
  async ({ recipeId, dietaryPreferences }) => {
    const recipe = await recipeApi.getRecipeById(recipeId);
    if (!recipe) {
      return {
        isError: true,
        content: [{ type: "text", text: `Recipe ${recipeId} was not found.` }],
      };
    }
    const result = await bedrock.suggestIngredientSubstitutions({
      recipe,
      dietaryPreferences,
    });
    return {
      content: [{ type: "text", text: JSON.stringify(result) }],
    };
  },
);

async function main() {
  await server.connect(new StdioServerTransport());
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`PantryPilot MCP server failed: ${message}\n`);
  process.exitCode = 1;
});
