import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import App from "../../App";
import { AppStateProvider } from "../../state/AppStateProvider";
import { demoRecipes } from "../../services/api/demo/recipes";

describe("saved recipe flow", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it("saves a recipe, displays it in the cookbook, and removes it", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/recipes/lemony-chickpea-bowl"]}>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", {
      level: 1,
      name: "Lemony chickpea bowls",
    });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Unsave" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Saved recipes" }));
    await screen.findByRole("heading", {
      level: 2,
      name: "Lemony chickpea bowls",
    });
    await user.click(
      screen.getByRole("button", {
        name: "Remove Lemony chickpea bowls from saved recipes",
      }),
    );

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "Nothing saved just yet",
      }),
    ).toBeInTheDocument();
  });

  it("opens a saved generated recipe and its full instructions from the local cache", async () => {
    const user = userEvent.setup();
    const generatedRecipe = {
      ...demoRecipes[0],
      id: "generated-lemony-chickpea-cakes-a1b2c3d4e5f6",
      title: "Lemony chickpea and spinach cakes",
      instructions: [
        "Mash chickpeas with lemon zest.",
        "Fold spinach through the mixture and shape small cakes.",
        "Pan-fry until golden and serve with lemon.",
      ],
    };
    window.localStorage.setItem(
      "pantrypilot.saved-recipes.v1",
      JSON.stringify([generatedRecipe.id]),
    );
    window.localStorage.setItem(
      "pantrypilot.generated-recipes.v1",
      JSON.stringify({ [generatedRecipe.id]: generatedRecipe }),
    );

    render(
      <MemoryRouter initialEntries={["/saved"]}>
        <AppStateProvider>
          <App />
        </AppStateProvider>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", {
      level: 2,
      name: generatedRecipe.title,
    });
    await user.click(screen.getByRole("link", { name: `Open recipe ${generatedRecipe.title}` }));

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: generatedRecipe.title,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(generatedRecipe.instructions[2]),
    ).toBeInTheDocument();
  });
});
