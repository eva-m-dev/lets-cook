import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppStateProvider } from "./AppStateProvider";
import { useAppState } from "./appStateContext";

function SavedRecipeProbe() {
  const {
    savedRecipeIds,
    recipeApprovalStatuses,
    saveRecipe,
    removeSavedRecipe,
    setRecipeApproval,
  } = useAppState();
  return (
    <>
      <p>{savedRecipeIds.join(",") || "No saved recipes"}</p>
      <p>{recipeApprovalStatuses["lemony-chickpea-bowl"] ?? "pending"}</p>
      <button
        type="button"
        onClick={() => setRecipeApproval("lemony-chickpea-bowl", "approved")}
      >
        Approve sample recipe
      </button>
      <button type="button" onClick={() => saveRecipe("lemony-chickpea-bowl")}>
        Save sample recipe
      </button>
      <button
        type="button"
        onClick={() => setRecipeApproval("lemony-chickpea-bowl", "rejected")}
      >
        Reject sample recipe
      </button>
      <button
        type="button"
        onClick={() => removeSavedRecipe("lemony-chickpea-bowl")}
      >
        Remove sample recipe
      </button>
    </>
  );
}

describe("saved recipe state", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it("persists saved recipe ids and removes them from the saved list", async () => {
    const user = userEvent.setup();
    const renderProbe = () =>
      render(
        <AppStateProvider>
          <SavedRecipeProbe />
        </AppStateProvider>,
      );
    const firstRender = renderProbe();

    await user.click(
      screen.getByRole("button", { name: "Save sample recipe" }),
    );
    expect(screen.getByText("No saved recipes")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Approve sample recipe" }),
    );
    expect(screen.getByText("approved")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Save sample recipe" }),
    );
    expect(screen.getByText("lemony-chickpea-bowl")).toBeInTheDocument();

    firstRender.unmount();
    renderProbe();
    expect(screen.getByText("lemony-chickpea-bowl")).toBeInTheDocument();
    expect(screen.getByText("approved")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Reject sample recipe" }),
    );
    expect(screen.getByText("No saved recipes")).toBeInTheDocument();
    expect(screen.getByText("rejected")).toBeInTheDocument();
  });
});
