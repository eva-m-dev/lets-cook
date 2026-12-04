import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoRecipes } from "../../services/api/demo/recipes";
import type { Recipe } from "../../types/recipe";

describe("AWS saved recipes", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.resetModules();
    vi.stubEnv("VITE_API_MODE", "aws");
    vi.stubEnv("VITE_API_BASE_URL", "/");
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("saves full recipes to the account and opens them after reloading", async () => {
    const records = new Map<string, Recipe>();
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const path = String(input);
      expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer test-token");
      if (path === "/api/saved-recipes") {
        return Response.json([...records.values()]);
      }
      if (path.startsWith("/api/saved-recipes/") && init?.method === "PUT") {
        const recipe: Recipe = JSON.parse(String(init.body));
        records.set(recipe.id, recipe);
        return Response.json(recipe);
      }
      if (path.startsWith("/api/saved-recipes/") && init?.method === "DELETE") {
        records.delete(decodeURIComponent(path.split("/").pop() ?? ""));
        return Response.json({ ok: true });
      }
      if (path === `/api/recipes/${demoRecipes[0].id}`) {
        return Response.json(demoRecipes[0]);
      }
      throw new Error(`Unexpected request: ${path}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    const [{ default: App }, { AppStateProvider }, { setBackendAccessTokenProvider }] = await Promise.all([
      import("../../App"),
      import("../../state/AppStateProvider"),
      import("../../services/api/aws/backendClient"),
    ]);
    setBackendAccessTokenProvider(async () => "test-token");
    const user = userEvent.setup();
    const renderApp = (path: string) => render(
      <MemoryRouter initialEntries={[path]}>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    const first = renderApp(`/recipes/${demoRecipes[0].id}`);
    await screen.findByRole("heading", { name: demoRecipes[0].title });
    await user.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByRole("button", { name: "Unsave" })).toBeInTheDocument();
    expect(records.get(demoRecipes[0].id)?.instructions).toEqual(demoRecipes[0].instructions);

    first.unmount();
    renderApp("/saved");
    expect(await screen.findByRole("heading", { name: demoRecipes[0].title })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: `Open recipe ${demoRecipes[0].title}` }));
    expect(await screen.findByText(demoRecipes[0].instructions[0])).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unsave" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unsave" }));
    expect(await screen.findByRole("button", { name: "Save" })).toBeInTheDocument();
    expect(records.has(demoRecipes[0].id)).toBe(false);
  });

  it("restores a generated recipe from its saved snapshot", async () => {
    const generated = { ...demoRecipes[0], id: "generated-example", title: "Generated dinner" };
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      if (String(input) === "/api/saved-recipes") return Response.json([generated]);
      throw new Error(`Unexpected request: ${String(input)}`);
    }));
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("../../App"),
      import("../../state/AppStateProvider"),
    ]);
    render(
      <MemoryRouter initialEntries={["/saved"]}>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: generated.title })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: `Open recipe ${generated.title}` }));
    expect(await screen.findByText(generated.instructions[0])).toBeInTheDocument();
  });

  it("keeps a recipe unsaved when the cloud write fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      if (String(input) === "/api/saved-recipes") return Response.json([]);
      if (init?.method === "PUT") return new Response("Save unavailable", { status: 503 });
      if (String(input) === `/api/recipes/${demoRecipes[0].id}`) return Response.json(demoRecipes[0]);
      throw new Error(`Unexpected request: ${String(input)}`);
    }));
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("../../App"),
      import("../../state/AppStateProvider"),
    ]);
    render(
      <MemoryRouter initialEntries={[`/recipes/${demoRecipes[0].id}`]}>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Save unavailable");
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("shows a failed initial load and allows retry", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("unavailable", { status: 503 }))
      .mockResolvedValueOnce(Response.json([]));
    vi.stubGlobal("fetch", fetchMock);
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("../../App"),
      import("../../state/AppStateProvider"),
    ]);
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/saved"]}>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("unavailable");
    await user.click(screen.getByRole("button", { name: "Retry loading saved recipes" }));
    expect(await screen.findByText("Nothing saved just yet")).toBeInTheDocument();
  });
});
