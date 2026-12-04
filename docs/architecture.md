# Architecture

Let's Cook is a React application with interchangeable recipe APIs and AI providers. The default demo is a static site: GitHub Pages serves the app and its bundled recipe catalog without a backend.

```mermaid
flowchart LR
  UI[React screens] --> State[React Context]
  State --> Workflow[Recipe search workflow]
  Workflow --> Demo[Demo API and mock AI]
  Workflow --> Ollama[Ollama API]
  Workflow --> AWS[API Gateway and Lambda]
  AWS --> Bedrock[Amazon Bedrock]
  AWS --> DynamoDB[DynamoDB saved recipes]
  Auth[Cognito] --> AWS
  State --> Local[Browser LocalStorage]
```

The diagram shows alternative paths, not services that must all run together:

- **Demo:** `DemoRecipeApi` searches the bundled catalog; `MockAiProvider` returns simulated recommendations and swaps.
- **Ollama:** the browser calls Ollama to generate recipes and swaps. Recipe generation does not retrieve the bundled catalog.
- **AWS:** the optional CDK stack hosts the frontend in private S3 behind CloudFront. Cognito signs users in, and CloudFront forwards `/api/*` to an API Gateway HTTP API and Node.js Lambda. Lambda retrieves catalog context and calls Bedrock directly to generate recipes and swaps. Lambda also manages DynamoDB saved recipes. This infrastructure has not been deployed or verified end-to-end.

`RecipeApi` and `AiProvider` provide the service boundaries. The demo activity panel shows simulated MCP tool wrappers; the AWS activity panel reports direct retrieval and Bedrock calls without MCP. The local Ollama MCP client and the external stdio MCP entry point are separate command-line integrations. See [MCP design](mcp-design.md).

Hash routing supports static hosting; the Pages workflow sets the Vite base path to the repository name.

## State and persistence

React Context shares the pantry, dietary preferences, search results and saved-recipe state. In demo and Ollama modes, saved recipe IDs and generated recipes are stored in browser LocalStorage. Pantry, preferences, substitution reviews and notes remain browser-local in all modes.

When `VITE_API_MODE=aws`, saved recipes are complete snapshots stored in DynamoDB under the authenticated user's Cognito subject. Generated recipes are held in memory during the session and restored from DynamoDB when saved. Browser-saved recipes are not automatically imported into AWS. Cognito session tokens are held in browser session storage.

See the [README](../README.md) for setup and the other documents for [AI workflow](ai-workflow.md), [retrieval](rag-design.md) and [AWS](aws-roadmap.md).
