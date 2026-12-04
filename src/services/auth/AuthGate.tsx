import { useEffect, useState, type PropsWithChildren } from "react";
import { cloudAuthEnabled, getUserManager, signOut } from "./cognito";

type AuthState = "loading" | "signed-out" | "signed-in" | "error";
let callbackPromise: Promise<void> | undefined;

async function initializeAuth(): Promise<boolean> {
  const manager = getUserManager();
  const parameters = new URLSearchParams(window.location.search);
  if (parameters.has("code") || parameters.has("error")) {
    callbackPromise ??= manager.signinRedirectCallback().then(() => {
      window.history.replaceState(null, "", `${window.location.pathname}#/`);
    }).finally(() => { callbackPromise = undefined; });
    await callbackPromise;
  }
  const user = await manager.getUser();
  return !!user && !user.expired && !!user.access_token;
}

export function AuthGate({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>(cloudAuthEnabled ? "loading" : "signed-in");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!cloudAuthEnabled) return;
    let active = true;
    let removeExpired: (() => void) | undefined;
    let removeUnloaded: (() => void) | undefined;
    let removeLoaded: (() => void) | undefined;
    try {
      const events = getUserManager().events;
      removeExpired = events.addAccessTokenExpired(() => {
        if (active) setState("signed-out");
      });
      removeUnloaded = events.addUserUnloaded(() => {
        if (active) setState("signed-out");
      });
      removeLoaded = events.addUserLoaded((user) => {
        if (active && !user.expired && user.access_token) setState("signed-in");
      });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not initialize sign-in.");
      setState("error");
      return;
    }
    initializeAuth().then((signedIn) => {
      if (active) setState(signedIn ? "signed-in" : "signed-out");
    }).catch((failure: unknown) => {
      if (active) {
        setError(failure instanceof Error ? failure.message : "Could not initialize sign-in.");
        setState("error");
      }
    });
    return () => {
      active = false;
      removeExpired?.();
      removeUnloaded?.();
      removeLoaded?.();
    };
  }, []);

  if (!cloudAuthEnabled) return children;
  if (state !== "signed-in") {
    return (
      <main className="page-content">
        <h1 className="page-title">Lets cook</h1>
        {state === "loading" ? <p role="status">Checking your account...</p> : (
          <>
            <p>Sign in to use the AWS-backed app and your saved recipes.</p>
            {error && <p className="error-message" role="alert">{error}</p>}
            {state === "signed-out" && (
              <button className="search-button" type="button" onClick={() => {
                getUserManager().signinRedirect().catch((failure: unknown) => {
                  setError(failure instanceof Error ? failure.message : "Could not start sign-in.");
                });
              }}>Sign in</button>
            )}
          </>
        )}
      </main>
    );
  }

  return (
    <>
      <div className="cloud-account">
        {error && <span className="error-message" role="alert">{error}</span>}
        <button type="button" onClick={() => {
          signOut().catch((failure: unknown) => {
            setError(failure instanceof Error ? failure.message : "Could not sign out.");
          });
        }}>Sign out</button>
      </div>
      {children}
    </>
  );
}
