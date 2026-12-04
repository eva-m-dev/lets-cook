import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { demoRecipes } from "../api/demo/recipes";
import { AiAssistantPanel } from "./AiAssistantPanel";

describe("AiAssistantPanel", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it("lets users edit, approve, reject, and persist swap feedback", async () => {
    const user = userEvent.setup();
    const recipe = demoRecipes[0];
    const renderPanel = () =>
      render(<AiAssistantPanel recipe={recipe} dietaryPreferences={[]} />);

    const firstRender = renderPanel();
    await user.click(
      screen.getByRole("button", { name: /suggest ingredient swaps/i }),
    );
    await screen.findByText(/prepared 3 simulated suggestions/i);

    const suggestedInputs = screen.getAllByRole("textbox", {
      name: /^Suggested ingredient for /,
    });
    await user.clear(suggestedInputs[0]);
    await user.type(suggestedInputs[0], "butter beans");
    const approveButton = screen.getAllByRole("button", { name: /^Approve swap for / })[0];
    const rejectButton = screen.getAllByRole("button", { name: /^Reject swap for / })[1];
    await user.click(approveButton);
    await user.click(rejectButton);
    expect(approveButton).toHaveAttribute("aria-pressed", "true");
    expect(rejectButton).toHaveAttribute("aria-pressed", "true");
    await user.type(
      screen.getByRole("textbox", { name: /personal notes/i }),
      "The bean swap worked well.",
    );
    await user.click(screen.getByRole("button", { name: /save notes/i }));

    expect(screen.getByText("approved")).toBeInTheDocument();
    expect(screen.getByText("rejected")).toBeInTheDocument();
    expect(screen.getByText("Saved in this browser")).toBeInTheDocument();

    firstRender.unmount();
    renderPanel();
    expect(screen.getByText("Your approved swaps")).toBeInTheDocument();
    expect(screen.getByText("butter beans")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /suggest ingredient swaps/i }),
    );
    await screen.findByText(/prepared 3 simulated suggestions/i);

    expect(
      screen.getAllByRole("textbox", { name: /^Suggested ingredient for / })[0],
    ).toHaveValue("butter beans");
    expect(
      screen.getByRole("textbox", { name: /personal notes/i }),
    ).toHaveValue("The bean swap worked well.");
    expect(screen.getByText("approved")).toBeInTheDocument();
    expect(screen.getByText("rejected")).toBeInTheDocument();
  });
});
