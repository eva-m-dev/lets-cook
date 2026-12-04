import { cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("AI provider badge", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
    window.localStorage.clear();
  });

  it.each([
    ["mock", "Demo AI · simulated"],
    ["ollama", "Ollama AI · local"],
    ["bedrock", "Amazon Bedrock · server"],
  ])("shows the selected %s provider in the header", async (mode, label) => {
    vi.stubEnv("VITE_AI_MODE", mode);
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("./App"),
      import("./state/AppStateProvider"),
    ]);

    render(
      <MemoryRouter>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("supports skipping navigation and moves focus on route changes", async () => {
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("./App"),
      import("./state/AppStateProvider"),
    ]);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    await user.tab();
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
    await user.click(screen.getByRole("link", { name: "Saved recipes" }));
    expect(screen.getByRole("main")).toHaveFocus();
    expect(document.title).toBe("Saved recipes | Lets Cook");
  });

  it("has no automated WCAG violations on the pantry screen", async () => {
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("./App"),
      import("./state/AppStateProvider"),
    ]);
    const { container } = render(
      <MemoryRouter>
        <AppStateProvider><App /></AppStateProvider>
      </MemoryRouter>,
    );
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    try {
      const results = await axe.run(container, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        rules: { "color-contrast": { enabled: false } },
      });
      expect(results.violations).toEqual([]);
    } finally {
      canvas.mockRestore();
    }
  });

  it("generates recipes on demand and keeps a saved recipe after reload", async () => {
    vi.stubEnv("VITE_AI_MODE", "ollama");
    const makeReply = (title: string) =>
      new Response(JSON.stringify({
        message: { content: JSON.stringify({
          title,
          description: "A simple meal.",
          prepTimeMinutes: 5,
          cookTimeMinutes: 20,
          difficulty: "Easy",
          ingredients: [{ name: "Rice", quantity: "1 cup" }],
          instructions: ["Cook the rice thoroughly."],
          dietaryTags: [],
          explanation: "Uses your rice.",
        }) },
      }), { status: 200 });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(makeReply("Rice bowl"))
      .mockResolvedValueOnce(makeReply("Rice skillet"));
    vi.stubGlobal("fetch", fetchMock);
    const [{ default: App }, { AppStateProvider }] = await Promise.all([
      import("./App"),
      import("./state/AppStateProvider"),
    ]);
    const user = userEvent.setup();
    const renderApp = (path = "/") => render(
      <MemoryRouter initialEntries={[path]}>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </MemoryRouter>,
    );
    const firstRender = renderApp();
    await user.click(screen.getByRole("button", { name: /rice/i }));
    await user.click(screen.getByRole("button", { name: "Find recipes" }));
    expect(await screen.findByRole("heading", { name: "Rice bowl" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("button", { name: "Save Rice bowl" }));
    await user.click(screen.getByRole("button", { name: "Generate another recipe" }));
    expect(await screen.findByRole("heading", { name: "Rice skillet" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).messages[1].content).toContain("Rice bowl");

    firstRender.unmount();
    renderApp("/saved");
    await user.click(await screen.findByRole("link", { name: /open recipe/i }));
    expect(await screen.findByText("Cook the rice thoroughly.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unsave" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
