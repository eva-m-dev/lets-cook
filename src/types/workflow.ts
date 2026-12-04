export interface WorkflowStep {
  id: "input" | "retrieval" | "mcp" | "generation" | "approval";
  title: string;
  status: "complete" | "waiting";
  detail: string;
}

export interface McpToolExecutionSummary {
  name: "search_recipes" | "find_substitutions";
  description: string;
  inputSummary: string;
  outputSummary: string;
}

export interface RecipeSearchActivity {
  providerName: string;
  simulated: boolean;
  mcpProtocol: "simulated" | "none";
  recipeSource: "generated" | "retrieved";
  ragStatus: "Simulated" | "Exact ingredient overlap" | "Not used";
  retrievedCount: number;
  toolExecutions: McpToolExecutionSummary[];
  approvalStatus: string;
  promptContext: string;
  steps: WorkflowStep[];
}

export type RecipeApprovalStatus = "pending" | "approved" | "rejected";

export interface RecipeSearchWorkflowResult {
  recommendations: import("./recipe").RecipeMatch[];
  explanations: Record<string, string>;
  activity: RecipeSearchActivity;
  hasMoreRecommendations: boolean;
}
