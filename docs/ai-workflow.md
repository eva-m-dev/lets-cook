# AI Workflow

The app selects an `AiProvider` using `VITE_AI_MODE`:

| Mode | Recipe suggestions | Ingredient swaps |
| --- | --- | --- |
| `mock` | Selects up to three ranked recipes from the bundled catalog. | Uses predefined simulated suggestions. |
| `ollama` | Generates one complete recipe directly from the pantry and preferences; it does not retrieve demo recipes. | Calls the local Ollama model. |
| `bedrock` | Lambda searches the catalog directly and passes results to Bedrock to generate up to three new recipes. | Lambda calls Bedrock directly for a catalog or generated recipe. |

Ollama recipe generation requests structured JSON, validates the response and retries once if the recipe is invalid. The Bedrock provider uses the Converse API, validates JSON with Zod, and filters candidates, including those without a pantry match or the requested dietary tags. Both providers can still produce incorrect ingredients, labels or instructions: users must check food safety and dietary suitability.

Ollama and Bedrock results offer **Generate another recipe**; the demo loads more results as the user scrolls or selects **Load more recipes** when available. The activity panel reports direct catalog retrieval and Bedrock calls for AWS, simulated tool wrappers for the demo, and no MCP tools for the browser's Ollama workflow.

On the recipe detail screen, users can request and review substitutions. Review decisions and notes are stored in browser LocalStorage; they are not sent back to the model. Saving a recipe is separate: demo and Ollama use browser storage, while AWS mode saves a snapshot to the signed-in user's account.

`ApiBedrockProvider` proxies browser requests to the backend; AWS credentials remain server-side. See [retrieval](rag-design.md), [MCP design](mcp-design.md) and the [README](../README.md) for configuration.
