# Optional AWS Integration

The CDK code demonstrates an AWS alternative to the static demo. It can be synthesized locally, but has **not** been deployed or verified end-to-end.

| Capability | Current implementation |
| --- | --- |
| Hosting | Private S3 bucket and CloudFront; `/api/*` is proxied to API Gateway. |
| Sign-in | Cognito user pool and public OAuth authorization-code client; the browser uses PKCE. |
| API | API Gateway HTTP API and Node.js Lambda. All application routes except health require a Cognito JWT with the `openid` scope. |
| AI and retrieval | Lambda performs exact-overlap catalog search and calls Bedrock Converse directly to generate recipes and swaps. |
| Saved recipes | DynamoDB stores full recipe snapshots by authenticated Cognito subject. Existing browser saves are not imported. |
| MCP | Separate optional stdio demonstrations support external MCP clients and a local Ollama client. MCP is not used by the Lambda request path. |

The stack grants Lambda table access and, when `BEDROCK_MODEL_ARN` is configured, permission to invoke the specified model. Keep AWS credentials and privileged calls on the server. Cognito configuration in Vite variables is public; tokens are stored in the browser session.

Run `npm run aws:infra:check` and `npm run aws:infra:synth` to type-check and synthesize without creating resources. See the [README](../README.md#optional-aws-static-hosting) for deployment prerequisites, callback configuration and costs. GitHub Pages remains a separate demo that requires no AWS account.

## Possible future work

End-to-end deployment testing, operational monitoring and further production hardening are still needed before treating this as a production service. Semantic retrieval and a vector database are not implemented; see [recipe retrieval](rag-design.md).
