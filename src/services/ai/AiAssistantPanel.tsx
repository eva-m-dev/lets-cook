import { useState } from "react";
import {
  Check,
  LoaderCircle,
  MessageSquareText,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { aiProvider, aiProviderLabel } from "./index";
import type { SubstitutionResponse } from "./aiProvider";
import {
  readRecipeAiReview,
  saveRecipeAiReview,
  type RecipeAiReview,
  type SuggestionReview,
} from "../storage/aiReviewStorage";
import type { DietaryPreference, Recipe } from "../../types/recipe";

interface AiAssistantPanelProps {
  recipe: Recipe;
  dietaryPreferences: DietaryPreference[];
}

function originalIngredientFor(
  recipe: Recipe,
  suggestionId: string,
  storedName?: string,
): string {
  if (storedName) return storedName;
  const match = recipe.ingredients.find(
    ({ name }) =>
      suggestionId ===
      `${recipe.id}-${name.trim().toLocaleLowerCase().replace(/\s+/g, "-")}`,
  );
  return match?.name ?? "Ingredient";
}

export function AiAssistantPanel({
  recipe,
  dietaryPreferences,
}: AiAssistantPanelProps) {
  const [response, setResponse] = useState<SubstitutionResponse | null>(null);
  const [review, setReview] = useState<RecipeAiReview>(() =>
    readRecipeAiReview(recipe.id),
  );
  const [feedback, setFeedback] = useState(review.feedback);
  const [isLoading, setIsLoading] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generateSuggestions() {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const result = await aiProvider.suggestIngredientSubstitutions({
        recipe,
        dietaryPreferences,
      });
      setResponse(result);
    } catch {
      setError("We could not prepare suggestions just now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function updateReview(nextReview: RecipeAiReview) {
    setReview(nextReview);
    saveRecipeAiReview(recipe.id, nextReview);
  }

  function updateSuggestion(
    suggestionId: string,
    changes: Partial<SuggestionReview>,
    suggestedIngredient: string,
  ) {
    const existing = review.suggestions[suggestionId] ?? {
      status: "pending" as const,
      selectedIngredient: suggestedIngredient,
    };
    updateReview({
      ...review,
      suggestions: {
        ...review.suggestions,
        [suggestionId]: { ...existing, ...changes },
      },
    });
  }

  function saveFeedback() {
    updateReview({ ...review, feedback });
    setFeedbackSaved(true);
  }

  const decisions = Object.values(review.suggestions);
  const approvedCount = decisions.filter(
    ({ status }) => status === "approved",
  ).length;
  const rejectedCount = decisions.filter(
    ({ status }) => status === "rejected",
  ).length;

  const approvedSwaps = Object.entries(review.suggestions).filter(
    ([, swap]) => swap.status === "approved",
  );

  return (
    <section
      className="ai-assistant-panel"
      aria-labelledby="ai-assistant-heading"
    >
      <div className="ai-panel-header">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> Your Notes and Review
          </div>
          <h2 id="ai-assistant-heading">Try a thoughtful swap.</h2>
          <p>
            Review each idea, edit it to suit your kitchen, then approve or
            reject it.
          </p>
        </div>
        <div className="ai-provider-pill">
          <span />
          {aiProviderLabel}
        </div>
      </div>

      {approvedSwaps.length > 0 && (
        <div className="ai-saved-swaps">
          <p className="ai-saved-swaps-title">Your approved swaps</p>
          <ul>
            {approvedSwaps.map(([id, swap]) => (
              <li key={id}>
                <span>
                  {originalIngredientFor(recipe, id, swap.originalIngredient)}
                </span>
                <span aria-hidden="true"> → </span>
                <span className="visually-hidden"> replaced with </span>
                <strong>{swap.selectedIngredient}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        className="ai-generate-button"
        type="button"
        onClick={generateSuggestions}
        aria-disabled={isLoading}
      >
        {isLoading ? (
          <>
            <LoaderCircle className="loading-spinner" size={15} /> Thinking
            through swaps...
          </>
        ) : (
          <>
            <Sparkles size={15} /> Suggest ingredient swaps
          </>
        )}
      </button>
      <p className="visually-hidden" role="status">
        {isLoading ? "Thinking through swaps..." : ""}
      </p>
      {error && (
        <p className="ai-error" role="alert">
          {error}
        </p>
      )}

      <p className="ai-result-note" role="status" aria-atomic="true">
        {response && (
          <>
            {response.providerName}{" "}
            {response.simulated ? "prepared" : "generated"}{" "}
            {response.suggestions.length}
            {response.simulated ? " simulated" : ""} suggestion
            {response.suggestions.length === 1 ? "" : "s"}. {approvedCount}{" "}
            approved, {rejectedCount} rejected.
          </>
        )}
      </p>
      {response && (
        <div>
          {response.suggestions.length ? (
            <div className="swap-list">
              {response.suggestions.map((suggestion) => {
                const decision = review.suggestions[suggestion.id] ?? {
                  status: "pending",
                  selectedIngredient: suggestion.suggestedIngredient,
                };
                return (
                  <article className="swap-card" key={suggestion.id}>
                    <div className="swap-card-heading">
                      <strong>
                        Instead of {suggestion.originalIngredient}
                      </strong>
                      <span className={`review-state ${decision.status}`}>
                        {decision.status}
                      </span>
                    </div>
                    <label
                      className="swap-replacement-label"
                      htmlFor={`swap-${suggestion.id}`}
                    >
                      Suggested ingredient
                      <span className="visually-hidden"> for {suggestion.originalIngredient}</span>
                    </label>
                    <input
                      className="swap-edit-input"
                      id={`swap-${suggestion.id}`}
                      value={decision.selectedIngredient}
                      onChange={(event) =>
                        updateSuggestion(
                          suggestion.id,
                          {
                            status: "pending",
                            selectedIngredient: event.target.value,
                          },
                          suggestion.suggestedIngredient,
                        )
                      }
                    />
                    <p className="swap-reason">{suggestion.rationale}</p>
                    <div className="swap-actions">
                      <button
                        className="decision-button approve"
                        type="button"
                        aria-pressed={decision.status === "approved"}
                        onClick={() =>
                          updateSuggestion(
                            suggestion.id,
                            {
                              status: "approved",
                              originalIngredient: suggestion.originalIngredient,
                            },
                            suggestion.suggestedIngredient,
                          )
                        }
                        disabled={!decision.selectedIngredient.trim()}
                      >
                        <ThumbsUp size={12} /> Approve<span className="visually-hidden"> swap for {suggestion.originalIngredient}</span>
                      </button>
                      <button
                        className="decision-button"
                        type="button"
                        aria-pressed={decision.status === "rejected"}
                        onClick={() =>
                          updateSuggestion(
                            suggestion.id,
                            {
                              status: "rejected",
                              originalIngredient: suggestion.originalIngredient,
                            },
                            suggestion.suggestedIngredient,
                          )
                        }
                      >
                        <ThumbsDown size={12} /> Reject<span className="visually-hidden"> swap for {suggestion.originalIngredient}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="ai-result-note">
              No swaps matched the selected dietary preferences for this recipe.
            </p>
          )}
        </div>
      )}

      <div className="ai-feedback">
        <label htmlFor="ai-feedback">
          <MessageSquareText size={14} /> Personal Notes
        </label>
        <textarea
          className="feedback-textarea"
          id="ai-feedback"
          placeholder="Add your personal notes here"
          value={feedback}
          onChange={(event) => {
            setFeedback(event.target.value);
            setFeedbackSaved(false);
          }}
        />
        <div className="feedback-footer">
          <button
            className="feedback-save"
            type="button"
            onClick={saveFeedback}
          >
            <Check size={13} /> Save notes
          </button>
          {feedbackSaved && (
            <span className="feedback-confirmation" role="status">
              Saved in this browser
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
