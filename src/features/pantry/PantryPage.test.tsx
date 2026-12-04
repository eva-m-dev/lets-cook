import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppStateProvider } from "../../state/AppStateProvider";
import { PantryPage } from "./PantryPage";

function renderPantry() {
  return render(
    <MemoryRouter>
      <AppStateProvider>
        <PantryPage />
      </AppStateProvider>
    </MemoryRouter>,
  );
}

describe("ingredient input", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem("pantrypilot.pantry.v1", JSON.stringify([]));
  });
  afterEach(() => cleanup());

  it("starts a new pantry with pasta, tomatoes, and cheese", () => {
    window.localStorage.removeItem("pantrypilot.pantry.v1");
    renderPantry();

    for (const ingredient of ["Pasta", "Tomatoes", "Cheese"]) {
      expect(screen.getByRole("button", { name: `Remove ${ingredient}` }))
        .toBeInTheDocument();
    }
    expect(screen.getByText("3 ingredients")).toBeInTheDocument();
  });

  it("keeps an explicitly emptied pantry empty", () => {
    renderPantry();
    expect(screen.getByText("No ingredients yet. Add an ingredient to get started."))
      .toBeInTheDocument();
  });

  it("preserves added ingredients when reopening the pantry", async () => {
    const user = userEvent.setup();
    const { unmount } = renderPantry();
    await user.type(screen.getByRole("textbox", { name: "Add an ingredient" }), "chickpeas");
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    await user.click(screen.getByRole("button", { name: "Add Rice" }));

    unmount();
    renderPantry();
    expect(screen.getByRole("button", { name: "Remove chickpeas" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Rice" })).toBeInTheDocument();
  });

  it("accepts multiple ingredients, Unicode, and common food punctuation", async () => {
    const user = userEvent.setup();
    renderPantry();
    const input = screen.getByRole("textbox", { name: "Add an ingredient" });
    expect(input).toHaveAccessibleDescription(
      "Start with a few ingredients you already have.",
    );
    await user.type(input, "tomatoes, crème-fraîche, baker's, 1/2");
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));

    for (const ingredient of ["tomatoes", "crème-fraîche", "baker's", "1/2"]) {
      expect(screen.getByRole("button", { name: `Remove ${ingredient}` }))
        .toBeInTheDocument();
    }
    expect(input).toHaveValue("");
  });

  it("keeps keyboard focus usable when adding or removing ingredients", async () => {
    const user = userEvent.setup();
    renderPantry();
    const input = screen.getByRole("textbox", { name: "Add an ingredient" });
    await user.click(screen.getByRole("button", { name: "Add Rice" }));
    expect(input).toHaveFocus();
    expect(screen.getByText("1 ingredient")).toHaveAttribute("role", "status");
    await user.click(screen.getByRole("button", { name: "Remove Rice" }));
    expect(input).toHaveFocus();
    expect(screen.getByText("0 ingredients")).toHaveAttribute("role", "status");
  });

  it.each([
    "<script>alert(1)</script>",
    "<?php echo 1; ?>",
  ])("rejects markup without adding ingredients or discarding input", async (value) => {
    const user = userEvent.setup();
    renderPantry();
    const input = screen.getByRole("textbox", { name: "Add an ingredient" });
    fireEvent.change(input, { target: { value } });
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Use letters");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/Start with a few ingredients.*Use letters/);
    expect(input).toHaveValue(value);
    expect(screen.getByText("No ingredients yet. Add an ingredient to get started."))
      .toBeInTheDocument();
  });

  it("rejects overlong values even if the browser limit is bypassed", async () => {
    const user = userEvent.setup();
    renderPantry();
    const input = screen.getByRole("textbox", { name: "Add an ingredient" });
    expect(input).toHaveAttribute("maxlength", "200");
    fireEvent.change(input, { target: { value: "a".repeat(201) } });
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    expect(screen.getByRole("alert")).toHaveTextContent("200 characters");
  });

  it("renders previously stored markup as text, not executable HTML", () => {
    const markup = "<script>alert(1)</script>";
    window.localStorage.setItem("pantrypilot.pantry.v1", JSON.stringify([markup]));
    const { container } = renderPantry();

    expect(screen.getByText(markup)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });
});
