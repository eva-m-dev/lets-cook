# Let's Cook

Let's Cook suggests recipes based on the ingredients and dietary preferences you enter. It supports three ways to run:

- **Demo:** Searches 50 bundled recipes and uses simulated AI suggestions. No AI service or backend is required.
- **Ollama:** A local model generates recipes and ingredient swaps. The browser connects to your Ollama server.
- **AWS:** An optional API Gateway and Lambda backend calls Amazon Bedrock directly to generate recipes and swaps. It requires a separate AWS deployment and configured model access.

The GitHub Pages workflow builds the demo version. Recipe data and simulated AI run in the browser; images and fonts are loaded from external services.

## Run locally

Use Node 24, as specified in `.nvmrc`. With [nvm](https://github.com/nvm-sh/nvm) installed:

```sh
nvm use
npm ci
npm run dev
```

Open the local URL printed by Vite. The default is demo mode.

The app uses hash routing for static hosting. In demo and Ollama modes, ingredients, dietary preferences, saved recipe IDs, generated recipes, swap reviews, and notes are stored in the browser's LocalStorage.

New pantries start with preselected pasta, tomatoes, and cheese.

Add ingredients with the input or the suggested pills. The input separates entries on spaces or commas.

## Commands

```sh
npm test
npm run lint
npm run build
npm run preview
```

The test suite includes an automated accessibility check for the pantry screen and keyboard interaction tests. Automated checks do not replace browser, keyboard, and screen-reader testing.

## Docker demonstration

The multi-stage Dockerfile builds the static demo with Node.js, then serves the built files with an unprivileged Nginx image:

```sh
docker build -t lets-cook-demo .
docker run -d --name lets-cook-demo -p 127.0.0.1:8080:8080 lets-cook-demo
```

Open `http://localhost:8080`. To stop it later: `docker stop lets-cook-demo`. To restart the stopped container, use `docker start lets-cook-demo`.

This image uses the demo API and simulated AI; it does not run Ollama, MCP, or the AWS backend. The Docker build limits its context to frontend sources and build files, excluding environment files and common credential files.

## Commit messages

This project uses Conventional Commits:

```text
<type>(<optional-scope>): <description>
```

For example, `feat: add recipe search`, `fix(auth): handle expired tokens`, or `feat!: change the recipe API`.

- Allowed types: `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, and `test`.
- Use a lowercase type and a non-empty description without a final period. Descriptions must not use sentence case, title case, PascalCase, or uppercase.
- Keep the first line at most 100 characters. Optional body and footer lines are also limited to 100 characters; blank lines between sections are recommended.
- Add `!` before the colon for a breaking change. An optional body or footer can provide details.

Running `npm ci` in a Git checkout installs a local commit-message hook. It rejects invalid messages before a commit is created and displays the validation errors. The same commitlint configuration checks commits pushed to `main` in GitHub Actions. Standard commitlint exceptions apply to messages such as merge commits; CI also permits a root commit named `Initial commit` for existing history.

To bypass local commit checks for a single commit, use `git commit --no-verify`. GitHub Actions still checks the commit message when it is pushed to `main`.

## Local AI with Ollama

Install [Ollama](https://ollama.com) and make sure its server is running. If it is not already running, start `ollama serve` in a separate terminal. Then pull the model and start the app:

```sh
ollama pull llama3.1:8b
VITE_AI_MODE=ollama npm run dev
```

Ollama creates one recipe using your ingredients and preferences, without searching the demo collection. Select **Generate another recipe** to request another. Generated recipes are stored in your browser so you can open and save them later.

Pantry matches are AI-estimated. Always check AI-generated ingredients and instructions for dietary suitability and food safety. The app validates Ollama's structured JSON response and retries once if it is invalid. If Ollama is unavailable, the model is missing, or responses remain invalid, the app shows an error rather than falling back to demo recipes.

### Local Ollama + MCP demonstration

This separate command-line example connects an MCP client to a local stdio MCP server. A tool-capable Ollama model can call `search_recipes` to search the bundled demo catalog, then use the results in its answer. It is independent of the browser's Ollama recipe generator, which does not use MCP or the catalog.

```sh
ollama pull llama3.1:8b
npm run mcp:ollama -- "Find recipes with chickpeas and spinach"
```

The Ollama server must be running. Optionally set `OLLAMA_BASE_URL` and `OLLAMA_MODEL` for the CLI. The model must support tool calling; tool calls are printed to stderr. Check all AI results for dietary suitability and food safety.

## Configuration

Set environment variables before starting Vite, or copy `.env.example` to `.env.local` and edit it. Restart Vite after changing them.

| Variable                        | Default                  | Purpose                                                                      |
| ------------------------------- | ------------------------ | ---------------------------------------------------------------------------- |
| `VITE_API_MODE`                 | `demo`                   | Recipe API: `demo` or `aws`.                                                 |
| `VITE_AI_MODE`                  | `mock`                   | AI provider: `mock`, `ollama`, or `bedrock`.                                 |
| `VITE_OLLAMA_BASE_URL`          | `http://localhost:11434` | Ollama server URL, as seen by the browser.                                   |
| `VITE_OLLAMA_MODEL`             | `llama3.1:8b`            | Installed Ollama model.                                                      |
| `VITE_DEMO_API_SIMULATE_ERRORS` | `false`                  | Set to `true` to exercise demo API error states.                             |
| `VITE_API_BASE_URL`             | `/` when unset           | Backend base URL for AWS-backed providers; it must not be empty in AWS mode. |
| `VITE_COGNITO_AUTHORITY`        | unset                    | Cognito issuer URL from the CDK output.                                      |
| `VITE_COGNITO_CLIENT_ID`        | unset                    | Cognito public app client ID from the CDK output.                            |
| `VITE_COGNITO_DOMAIN`           | unset                    | Cognito hosted login domain from the CDK output.                             |
| `VITE_BASE_PATH`                | `/`                      | Vite base path for hosting the app under a repository or other subpath.      |

Ollama mode bypasses recipe retrieval when generating recipes; the API mode remains separate. GitHub Pages uses `demo` and `mock`. The optional AWS CDK build selects `aws` and `bedrock` and uses the same-origin `/api` CloudFront proxy. Either AWS API mode or Bedrock AI mode requires Cognito configuration. AWS credentials stay on the server.

## Architecture

- `src/features` contains pantry, recipe, AI activity, and saved-recipe screens.
- `src/services/api` owns recipe retrieval, the DemoAPI dataset, and the optional API Gateway adapter.
- `src/services/ai` owns the AI provider contracts, prompts, demo and Ollama providers, and the Bedrock API proxy.
- `src/services/mcp` contains the browser demo's simulated tools. `server/src/mcpServer.ts` provides a separate MCP server for external stdio clients; the AWS Lambda does not use MCP.
- `src/services/storage` owns LocalStorage access.
- `src/state` shares pantry, preferences, search results, and saved recipe IDs.

The demo includes 50 curated recipes. Retrieval ranks by exact ingredient overlap; it does not use embeddings or vector search. See [the architecture notes](docs/architecture.md), [AI workflow](docs/ai-workflow.md), [RAG design](docs/rag-design.md), [MCP design](docs/mcp-design.md), and [AWS roadmap](docs/aws-roadmap.md).

## Optional AWS and MCP code

The separate AWS-oriented MCP server uses the AWS SDK default credential chain. It never reads AWS credentials from the frontend. Install the root dependencies, set `AWS_REGION`, `BEDROCK_MODEL_ID`, and `PANTRYPILOT_API_BASE_URL` in the server process, then run:

```sh
npm run mcp:check
npm run mcp:stdio
```

The stdio MCP server exposes `search_recipes` through the configured recipe API and `find_substitutions` through the server-side Bedrock provider. If that API requires authorization, set `PANTRYPILOT_ACCESS_TOKEN` to a valid Cognito access token in the server process. Do not commit or expose this token. This optional stdio entry point is for external clients and is independent of the AWS app.

The Lambda API supports health, ingredient and recipe retrieval, search, AI suggestions, substitutions and explanations, and saved-recipe endpoints. In AWS mode, Lambda searches the bundled catalog directly and passes the results to Bedrock as context; it also calls Bedrock directly for substitutions for bundled or generated recipes. All routes except health require a Cognito access token.

## GitHub Pages

The GitHub Actions workflow builds with Node 24 and derives the Vite base path from the repository name. Set the repository's Pages source to **GitHub Actions** in Settings. To deploy, open **Actions**, select **Deploy PantryPilot to GitHub Pages**, choose **Run workflow**, and select `main`. The workflow publishes `dist` as a static site; no backend is required. Pushing to `main` does not deploy automatically.

Separate lint, test, and commit-message workflows also run on pushes to `main`. The Pages workflow runs lint and tests independently before deployment; the separate commit-message check does not block it.

## Optional AWS static hosting

`infra/cdk` defines an optional S3 + CloudFront static host, Cognito user pool, API Gateway JWT authorizer, Lambda backend, and DynamoDB table. CloudFront proxies `/api/*` to API Gateway. Lambda calls Bedrock and stores complete saved-recipe snapshots under the authenticated user's Cognito subject. Browser-saved recipes are not automatically imported into AWS. Other browser state remains local.

```sh
npm run aws:infra:check
npm run aws:infra:synth
```

Synthesis is local and does not create AWS resources. The synth command builds the frontend with `VITE_API_MODE=aws`, `VITE_AI_MODE=bedrock`, `VITE_API_BASE_URL=/`, and `VITE_BASE_PATH=/`; regular builds and GitHub Pages remain demo/mock.

The AWS integration has not been deployed or verified end-to-end. To deploy it later:

1. Configure AWS credentials, a bootstrapped CDK environment, and Bedrock model access in your chosen region. Set `BEDROCK_MODEL_ID` and the matching `BEDROCK_MODEL_ARN` in the CDK environment. Optionally set a globally unique `COGNITO_DOMAIN_PREFIX`.
2. Build and deploy the stack from `infra/cdk` using CDK. Without a custom domain, the first deployment defaults `AUTH_APP_URL` to `http://localhost:5173/`; obtain the `WebsiteUrl`, `CognitoAuthority`, `CognitoClientId`, and `CognitoDomain` stack outputs.
3. Set `AUTH_APP_URL` to the website URL **with a trailing slash**, and set the three corresponding `VITE_COGNITO_*` variables to the Cognito outputs. Run `npm run aws:infra:synth` again and redeploy from `infra/cdk` so both the Cognito callback/logout URLs and the built frontend use the correct values. The first website build cannot sign in until this configuration is supplied.

For a custom domain, set `SITE_DOMAIN_NAME` and `SITE_CERTIFICATE_ARN` (an ACM certificate in `us-east-1`); configure DNS separately. For local browser development against the API, use an appropriate `AUTH_APP_URL`, set `API_CORS_ALLOW_ORIGIN` to the local origin, and configure `VITE_API_BASE_URL` to the API endpoint. Vite variables are public build-time configuration, not secrets. Cognito tokens are stored in the browser session. AWS resources and Bedrock usage can incur charges; retained resources may need separate cleanup.
