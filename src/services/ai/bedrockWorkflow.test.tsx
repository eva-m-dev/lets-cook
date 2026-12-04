import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { demoRecipes } from "../api/demo/recipes";
import { AiActivityPanel } from "../../features/ai-assistant/AiActivityPanel";

describe("direct AWS workflow", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("uses direct Bedrock results without running browser MCP tools", async () => {
    vi.stubEnv("VITE_AI_MODE", "bedrock");
    vi.stubEnv("VITE_API_BASE_URL", "/");
    vi.resetModules();
    const fetcher = vi.fn().mockResolvedValue(Response.json({
      providerName: "Amazon Bedrock",
      simulated: false,
      promptContext: "Recipe context",
      recommendations: [{
        recipe: {
          ...demoRecipes[0],
          id: "generated-example",
          availableIngredients: ["chickpeas"],
          missingIngredients: ["spinach"],
          matchPercent: 50,
        },
        explanation: "Uses chickpeas.",
      }],
      retrievedCount: 2,
    }));
    vi.stubGlobal("fetch", fetcher);
    const { executeRecipeSearchWorkflow } = await import("./recipeSearchWorkflow");
    const result = await executeRecipeSearchWorkflow({ ingredients: ["chickpeas"], dietaryPreferences: [] });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("/api/ai/recipe-suggestions");
    expect(result.activity.mcpProtocol).toBe("none");
    expect(result.activity.toolExecutions).toEqual([]);
    expect(result.activity.retrievedCount).toBe(2);
    expect(result.hasMoreRecommendations).toBe(true);

    render(<AiActivityPanel activity={result.activity} />);
    await userEvent.click(screen.getByText("AI activity"));
    expect(screen.getByText(/called Amazon Bedrock directly/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "MCP tool executions" })).not.toBeInTheDocument();
    expect(screen.queryByText("Simulated MCP tool executions")).not.toBeInTheDocument();
  });

  it("rejects a backend response without a valid retrieval count", async () => {
    vi.stubEnv("VITE_AI_MODE", "bedrock");
    vi.stubEnv("VITE_API_BASE_URL", "/");
    vi.resetModules();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
      providerName: "Amazon Bedrock",
      simulated: false,
      promptContext: "",
      recommendations: [],
    })));
    const { executeRecipeSearchWorkflow } = await import("./recipeSearchWorkflow");
    await expect(executeRecipeSearchWorkflow({ ingredients: ["chickpeas"], dietaryPreferences: [] }))
      .rejects.toThrow("did not report a valid recipe retrieval count");
  });
});
