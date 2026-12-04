# MCP Design

The project has the following distinct workflows and tool entry points:

| Component | What it does |
| --- | --- |
| Browser demo activity panel | Uses `src/services/mcp/simulatedTools.ts` wrappers for search and substitutions. These are **not** MCP protocol calls. The Ollama recipe-generation workflow does not use them. |
| Local Ollama MCP CLI | Runs a real MCP client and `server/src/localMcpServer.ts` over stdio. Ollama can call its read-only `search_recipes` tool to search the bundled catalog. |
| AWS Lambda | Searches recipes and calls Bedrock directly. It does not use MCP. |
| AWS-oriented stdio server | `server/src/mcpServer.ts` exposes recipe tools to an external MCP host, backed by the configured recipe API and Bedrock. |

## Local Ollama client and server

Start Ollama and install a tool-capable model, then run:

```sh
ollama pull llama3.1:8b
npm run mcp:ollama -- "Find recipes with chickpeas and spinach"
```

The CLI defaults to `http://localhost:11434` and `llama3.1:8b`; use `OLLAMA_BASE_URL` and `OLLAMA_MODEL` to change them. It discovers tools from the MCP server, passes their schemas to Ollama, executes requested tools and returns the model's answer. Tool calls are logged to stderr and limited to four. Model answers can misrepresent tool results, so verify recipes and dietary suitability.

This example searches demo recipes; the browser's separate Ollama workflow generates recipes without using the catalog or MCP.

## AWS Lambda

The Lambda request handler searches the bundled catalog directly and passes the results to Bedrock as context for generating recipes. For substitutions, it calls Bedrock directly with either a catalog recipe or a validated generated recipe. The AWS activity panel does not report MCP calls. This AWS path has not been deployed or verified against live Bedrock.

## AWS-oriented stdio entry point

Configure `AWS_REGION`, `BEDROCK_MODEL_ID` and `PANTRYPILOT_API_BASE_URL` in the host environment, then launch `npm run mcp:stdio` from an MCP host. The server uses the AWS SDK default credential chain for Bedrock. For a protected recipe API, also provide a valid Cognito access token as `PANTRYPILOT_ACCESS_TOKEN`. Do not commit credentials or tokens.

`search_recipes` calls the configured recipe API; `find_substitutions` loads a recipe from that API and calls Bedrock directly. The stdio entry point requires its own MCP host/client and is not started by the React app.
