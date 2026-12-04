import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => {
  const callbacks: { expired?: () => void } = {};
  const manager = {
    getUser: vi.fn(),
    signinRedirect: vi.fn(),
    signinRedirectCallback: vi.fn(),
    events: {
      addAccessTokenExpired: vi.fn((callback: () => void) => {
        callbacks.expired = callback;
        return () => { delete callbacks.expired; };
      }),
      addUserUnloaded: vi.fn(() => () => {}),
      addUserLoaded: vi.fn(() => () => {}),
    },
  };
  return { callbacks, manager, signOut: vi.fn() };
});

vi.mock("./cognito", () => ({
  cloudAuthEnabled: true,
  getUserManager: () => auth.manager,
  signOut: auth.signOut,
}));

import { AuthGate } from "./AuthGate";

describe("AWS authentication gate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/");
  });
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, "", "/");
  });

  it("completes the callback and gates access when the token expires", async () => {
    window.history.replaceState(null, "", "/?code=example&state=state");
    auth.manager.signinRedirectCallback.mockResolvedValue(undefined);
    auth.manager.getUser.mockResolvedValue({ expired: false, access_token: "token" });
    render(<AuthGate><p>Private content</p></AuthGate>);
    expect(await screen.findByText("Private content")).toBeInTheDocument();
    expect(auth.manager.signinRedirectCallback).toHaveBeenCalledOnce();
    expect(window.location.search).toBe("");
    auth.callbacks.expired?.();
    expect(await screen.findByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows sign-in failures instead of granting access", async () => {
    auth.manager.getUser.mockResolvedValue(null);
    auth.manager.signinRedirect.mockRejectedValue(new Error("Sign-in unavailable"));
    render(<AuthGate><p>Private content</p></AuthGate>);
    await userEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Sign-in unavailable"));
    expect(screen.queryByText("Private content")).not.toBeInTheDocument();
  });
});
