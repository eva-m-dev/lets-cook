import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  LoaderCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { AiActivityPanel } from "../ai-assistant/AiActivityPanel";
import { useAppState } from "../../state/appStateContext";

export function RecipesPage() {
  const loadMoreSentinel = useRef<HTMLDivElement>(null);
  const [loadMoreFocused, setLoadMoreFocused] = useState(false);
  const {
    matches,
    ingredients,
    isSearching,
    error,
    recommendationExplanations,
    searchActivity,
    setRecipeApproval,
    savedRecipeIds,
    savedRecipesLoading,
    savedRecipesError,
    savedRecipesLoadFailed,
    retrySavedRecipes,
    isUpdatingSavedRecipes,
    removeSavedRecipe,
    hasMoreRecipes,
    isLoadingMoreRecipes,
    moreRecipesError,
    loadMoreRecipes,
  } = useAppState();
  const savedCount = matches.filter((recipe) =>
    savedRecipeIds.includes(recipe.id),
  ).length;
  const isGenerated = searchActivity?.recipeSource === "generated";
  const approvalSummary =
    matches.length === 0
      ? "No recommendations to save"
      : `${savedCount} of ${matches.length} saved`;
  const activityForDisplay = searchActivity && {
    ...searchActivity,
    approvalStatus: approvalSummary,
    steps: searchActivity.steps.map((step) =>
      step.id === "approval"
        ? {
            ...step,
            title:
              savedCount > 0 ? "Recipes saved by you" : "Waiting for you to save",
            status: savedCount > 0 ? ("complete" as const) : ("waiting" as const),
            detail: approvalSummary,
          }
        : step,
    ),
  };

  useEffect(() => {
    const sentinel = loadMoreSentinel.current;
    if (
      !sentinel ||
      !hasMoreRecipes ||
      isGenerated ||
      isLoadingMoreRecipes ||
      moreRecipesError ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) void loadMoreRecipes();
      },
      { rootMargin: "320px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreRecipes, isGenerated, isLoadingMoreRecipes, loadMoreRecipes, moreRecipesError]);

  return (
    <section className="page-content">
      <div className="results-heading">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> A few ideas for tonight
          </div>
          <h1 className="page-title">Your recipe shortlist.</h1>
        </div>
        <Link className="text-link" to="/">
          <ArrowLeft size={15} /> Edit ingredients
        </Link>
      </div>
      {activityForDisplay && <AiActivityPanel activity={activityForDisplay} />}
      {savedRecipesError && <p className="error-message" role="alert">{savedRecipesError}</p>}
      {savedRecipesLoadFailed && <button type="button" onClick={retrySavedRecipes}>Retry loading saved recipes</button>}
      {isSearching ? (
        <div className="loading-state" role="status">
          <LoaderCircle className="loading-spinner" size={24} />
          Finding the best matches in your pantry...
        </div>
      ) : error ? (
        <div className="empty-results surface" role="alert">
          <h2>Couldn't find those recipes</h2>
          <p>{error}</p>
          <Link className="text-link" to="/">
            Back to ingredients
          </Link>
        </div>
      ) : matches.length === 0 ? (
        <div className="empty-results surface">
          <Search size={25} />
          <h2>Let's start with your pantry</h2>
          <p>Add a few ingredients, then we'll see what comes together.</p>
          <Link className="text-link" to="/">
            Add ingredients <ArrowLeft size={15} />
          </Link>
        </div>
      ) : (
        <>
          <p className="results-summary" role="status" aria-atomic="true">
            {isGenerated
              ? `${searchActivity?.providerName ?? "AI"} created ${matches.length} ${matches.length === 1 ? "recipe" : "recipes"} based on your pantry. ${searchActivity?.ragStatus === "Exact ingredient overlap" ? "Pantry matches use exact ingredient names." : "Pantry matches are AI-estimated."} Check ingredients and cooking instructions for dietary suitability and food safety.`
              : `Matched against ${ingredients.length} ingredients in your pantry. Showing ${matches.length} of ${searchActivity?.retrievedCount ?? matches.length} recipe matches.`}
          </p>
          <div className="recipes-grid">
            {matches.map((recipe) => (
              <article className="recipe-card" key={recipe.id}>
                <div className="recipe-photo">
                  <img
                    src={recipe.imageUrl}
                    alt={recipe.title}
                    loading="lazy"
                  />
                  <span className="match-pill">
                    {recipe.matchPercent}% pantry match
                  </span>
                </div>
                <div className="recipe-body">
                  <h2 className="recipe-title">{recipe.title}</h2>
                  <p className="recipe-description">{recipe.description}</p>
                  {recommendationExplanations[recipe.id] && (
                    <p className="recipe-reason">
                      {recommendationExplanations[recipe.id]}
                    </p>
                  )}
                  <div className="recipe-meta">
                    <span>
                      <Clock3 size={13} />{" "}
                      {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                    </span>
                    <span>{recipe.difficulty}</span>
                  </div>
                  <p className="tag-label">You have</p>
                  <div className="ingredient-match">
                    {recipe.availableIngredients
                      .slice(0, 4)
                      .map((ingredient) => (
                        <span className="match-tag" key={ingredient}>
                          {ingredient}
                        </span>
                      ))}
                    {recipe.availableIngredients.length > 4 && (
                      <span className="match-tag">
                        +{recipe.availableIngredients.length - 4}
                      </span>
                    )}
                    {recipe.availableIngredients.length === 0 && (
                      <span className="tag-label">No exact matches yet</span>
                    )}
                  </div>
                  <p className="tag-label">Still needed</p>
                  <div className="ingredient-match">
                    {recipe.missingIngredients.slice(0, 3).map((ingredient) => (
                      <span className="missing-tag" key={ingredient}>
                        {ingredient}
                      </span>
                    ))}
                    {recipe.missingIngredients.length > 3 && (
                      <span className="missing-tag">
                        +{recipe.missingIngredients.length - 3}
                      </span>
                    )}
                    {recipe.missingIngredients.length === 0 && (
                      <span className="match-tag">You're all set</span>
                    )}
                  </div>
                  <div className="recipe-review-actions">
                    <button
                      className={`recipe-save-inline${savedRecipeIds.includes(recipe.id) ? " saved" : ""}`}
                      type="button"
                      aria-disabled={savedRecipesLoading || savedRecipesLoadFailed || isUpdatingSavedRecipes}
                      onClick={() => void (savedRecipeIds.includes(recipe.id)
                        ? removeSavedRecipe(recipe.id)
                        : setRecipeApproval(recipe.id, "approved", recipe))}
                    >
                      {savedRecipeIds.includes(recipe.id) ? "Unsave" : "Save"}
                      <span className="visually-hidden"> {recipe.title}</span>
                    </button>
                  </div>
                  <Link
                    className="recipe-open-link"
                    to={`/recipes/${recipe.id}`}
                  >
                    Open recipe<span className="visually-hidden"> {recipe.title}</span> <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
          {(hasMoreRecipes || loadMoreFocused) && (
            <div className="recipe-load-more">
              {isLoadingMoreRecipes ? (
                <p className="recipe-load-message" role="status">
                  <LoaderCircle className="loading-spinner" size={15} />
                  Finding more recipe ideas...
                </p>
              ) : moreRecipesError ? (
                <p className="error-message" role="alert">{moreRecipesError}</p>
              ) : null}
              <button
                className="recipe-load-retry"
                type="button"
                aria-disabled={isLoadingMoreRecipes || !hasMoreRecipes}
                onFocus={() => setLoadMoreFocused(true)}
                onClick={() => void loadMoreRecipes()}
              >
                {!hasMoreRecipes ? "No more recipe ideas" : moreRecipesError
                  ? "Retry loading recipes" : isGenerated ? "Generate another recipe" : "Load more recipes"}
              </button>
              {!isGenerated && hasMoreRecipes && !isLoadingMoreRecipes && !moreRecipesError && (
                <div
                  className="recipe-load-sentinel"
                  ref={loadMoreSentinel}
                  aria-hidden="true"
                />
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
