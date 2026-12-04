import { UserManager, WebStorageStateStore } from "oidc-client-ts";

export const cloudAuthEnabled =
  import.meta.env.VITE_API_MODE === "aws" || import.meta.env.VITE_AI_MODE === "bedrock";

let manager: UserManager | undefined;

export function getUserManager(): UserManager {
  if (manager) return manager;
  const authority = import.meta.env.VITE_COGNITO_AUTHORITY;
  const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID;
  const domain = import.meta.env.VITE_COGNITO_DOMAIN;
  if (!authority || !clientId || !domain) {
    throw new Error("AWS mode requires VITE_COGNITO_AUTHORITY, VITE_COGNITO_CLIENT_ID, and VITE_COGNITO_DOMAIN.");
  }
  const redirectUri = new URL(import.meta.env.BASE_URL, window.location.origin).href;
  manager = new UserManager({
    authority,
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email",
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    automaticSilentRenew: true,
  });
  return manager;
}

export async function getAccessToken(): Promise<string | undefined> {
  if (!cloudAuthEnabled) return undefined;
  const userManager = getUserManager();
  let user = await userManager.getUser();
  if (user?.expired && user.refresh_token) {
    user = await userManager.signinSilent();
  }
  if (!user || user.expired || !user.access_token) {
    throw new Error("Your session has expired. Sign in again.");
  }
  return user.access_token;
}

export async function signOut(): Promise<void> {
  const userManager = getUserManager();
  await userManager.removeUser();
  const domain = import.meta.env.VITE_COGNITO_DOMAIN;
  if (!domain) throw new Error("VITE_COGNITO_DOMAIN is required to sign out.");
  const url = new URL("/logout", domain);
  url.searchParams.set("client_id", userManager.settings.client_id);
  url.searchParams.set("logout_uri", userManager.settings.redirect_uri);
  window.location.assign(url.href);
}
