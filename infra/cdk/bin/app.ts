import { App } from "aws-cdk-lib";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PantryPilotHostingStack } from "../lib/pantry-pilot-hosting-stack.js";

const repositoryRoot = fileURLToPath(new URL("../../..", import.meta.url));
const siteAssetPath = resolve(repositoryRoot, "dist");
const apiHandlerEntryPath = resolve(repositoryRoot, "server/src/apiHandler.ts");

if (!existsSync(siteAssetPath)) {
  throw new Error("dist/ is missing. Run npm run build before CDK synthesis.");
}

const app = new App();
new PantryPilotHostingStack(app, "PantryPilotHostingStack", {
  siteAssetPath,
  apiHandlerEntryPath,
});
