import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AppStateProvider } from "../../state/AppStateProvider";
import { useAppState } from "../../state/appStateContext";
import { starterIngredients } from "../../state/pantryDefaults";
import { RecipesPage } from "./RecipesPage";

let intersectionCallback: IntersectionObserverCallback | undefined;

class TestIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    intersectionCallback = callback;
  }

  observe() {}
  disconnect() {}
  unobserve() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: number[] = [];
}

function SearchHarness() {
  const { findRecipes, isSearching } = useAppState();
  return (
    <>
      <button type="button" onClick={findRecipes} disabled={isSearching}>
        Find sample recipes
      </button>
      <RecipesPage />
    </>
  );
}

describe("recipe recommendation review", () => {
  beforeEach(() => {
    window.localStorage.clear();
    intersectionCallback = undefined;
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("updates simulated workflow status as recommendations are reviewed", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      "pantrypilot.pantry.v1",
      JSON.stringify(starterIngredients),
    );
    render(
      <MemoryRouter>
        <AppStateProvider>
          <SearchHarness />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await user.click(
      screen.getByRole("button", { name: "Find sample recipes" }),
    );
    await waitFor(
      () =>
        expect(screen.getByText("Simulated AI activity")).toBeInTheDocument(),
      { timeout: 5000 },
    );
    await user.click(screen.getByText("Simulated AI activity"));
    expect(
      await screen.findAllByText("0 of 3 saved"),
    ).toHaveLength(2);

    const saveButtons = screen.getAllByRole("button", { name: /^Save / });
    await user.click(saveButtons[0]);
    expect(await screen.findAllByText("1 of 3 saved")).toHaveLength(2);

    await user.click(screen.getAllByRole("button", { name: /^Save / })[0]);
    await user.click(screen.getAllByRole("button", { name: /^Save / })[0]);
    expect(await screen.findAllByText("3 of 3 saved")).toHaveLength(2);
    expect(screen.getByText("Recipes saved by you")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Load more recipes" })).toBeInTheDocument();
    await waitFor(() => expect(intersectionCallback).toBeDefined());
    act(() => {
      intersectionCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });
    await waitFor(
      () =>
        expect(
          screen.getAllByRole("link", { name: /^Open recipe / }),
        ).toHaveLength(6),
      {
        timeout: 5000,
      },
    );
    expect(
      screen.getByText(/Showing 6 of \d+ recipe matches/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Showing 6 of 19 recipe matches/),
    ).toBeInTheDocument();
  }, 10000);

  it("loads more with a keyboard-accessible button without IntersectionObserver", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    window.localStorage.setItem("pantrypilot.pantry.v1", JSON.stringify(starterIngredients));
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AppStateProvider><SearchHarness /></AppStateProvider>
      </MemoryRouter>,
    );
    await user.click(screen.getByRole("button", { name: "Find sample recipes" }));
    const loadMore = await screen.findByRole("button", { name: "Load more recipes" }, { timeout: 5000 });
    loadMore.focus();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(screen.getAllByRole("link", { name: /^Open recipe / })).toHaveLength(6), {
      timeout: 5000,
    });
    expect(loadMore).toHaveFocus();
  }, 10000);
});
