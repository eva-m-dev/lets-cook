import { App } from "aws-cdk-lib";
import { Template, Match } from "aws-cdk-lib/assertions";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PantryPilotHostingStack } from "./pantry-pilot-hosting-stack.js";

describe("optional AWS infrastructure", () => {
  it("creates protected routes, a public PKCE client, and per-user recipe storage", () => {
    const outdir = mkdtempSync(join(tmpdir(), "lets-cook-cdk-test-"));
    try {
      const app = new App({ outdir });
      const stack = new PantryPilotHostingStack(app, "TestStack", {
        env: { account: "123456789012", region: "us-east-1" },
        siteAssetPath: resolve("public"),
        apiHandlerEntryPath: resolve("server/src/apiHandler.ts"),
      });
      const template = Template.fromStack(stack);
      template.resourceCountIs("AWS::DynamoDB::Table", 1);
      template.hasResourceProperties("AWS::DynamoDB::Table", {
        BillingMode: "PAY_PER_REQUEST",
        KeySchema: [
          { AttributeName: "pk", KeyType: "HASH" },
          { AttributeName: "sk", KeyType: "RANGE" },
        ],
      });
      template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
        GenerateSecret: false,
        AllowedOAuthFlows: ["code"],
      });
      template.hasResourceProperties("AWS::ApiGatewayV2::Authorizer", { AuthorizerType: "JWT" });
      template.hasResourceProperties("AWS::ApiGatewayV2::Route", {
        RouteKey: "GET /api/saved-recipes",
        AuthorizationType: "JWT",
        AuthorizerId: Match.anyValue(),
        AuthorizationScopes: ["openid"],
      });
      template.hasResourceProperties("AWS::ApiGatewayV2::Route", {
        RouteKey: "GET /api/health",
        AuthorizationType: "NONE",
      });
      const routes = Object.values(template.findResources("AWS::ApiGatewayV2::Route"))
        .map((route) => route.Properties);
      expect(routes).toHaveLength(10);
      for (const route of routes.filter((item) => item.RouteKey !== "GET /api/health")) {
        expect(route).toMatchObject({
          AuthorizationType: "JWT",
          AuthorizationScopes: ["openid"],
        });
      }
      template.hasResourceProperties("AWS::IAM::Policy", {
        PolicyDocument: {
          Statement: Match.arrayWith([Match.objectLike({
            Action: Match.arrayWith(["dynamodb:Query", "dynamodb:PutItem", "dynamodb:DeleteItem"]),
          })]),
        },
      });
    } finally {
      rmSync(outdir, { recursive: true, force: true });
    }
  });
});
