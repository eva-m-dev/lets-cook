import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Check,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { recipeApi } from "../../services/api";
import { AiAssistantPanel } from "../../services/ai/AiAssistantPanel";
import { useAppState } from "../../state/appStateContext";
import type { Recipe } from "../../types/recipe";

type DetailState =
  | { status: "loading" }
  | { status: "ready"; recipe: Recipe }
  | { status: "not-found" }
  | { status: "error" };

export function RecipeDetailPage() {
  const { recipeId } = useParams();
  const {
    dietaryPreferences,
    savedRecipeIds,
    savedRecipesLoading,
    savedRecipesError,
    savedRecipesLoadFailed,
    retrySavedRecipes,
    isUpdatingSavedRecipes,
    removeSavedRecipe,
    setRecipeApproval,
    generatedRecipeCache,
  } = useAppState();
  const [detail, setDetail] = useState<DetailState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    const cachedRecipe = generatedRecipeCache[recipeId ?? ""];
    if (cachedRecipe) {
      setDetail({ status: "ready", recipe: cachedRecipe });
      return () => {
        active = false;
      };
    }

    recipeApi
      .getRecipeById(recipeId ?? "")
      .then((recipe) => {
        if (!active) return;
        setDetail(
          recipe ? { status: "ready", recipe } : { status: "not-found" },
        );
      })
      .catch(() => {
        if (active) setDetail({ status: "error" });
      });
    return () => {
      active = false;
    };
  }, [recipeId, generatedRecipeCache]);

  useEffect(() => {
    if (detail.status === "ready") {
      document.title = `${detail.recipe.title} | Lets Cook`;
    }
  }, [detail]);

  if (detail.status === "loading") {
    return (
      <section className="detail-content">
        <div className="detail-state surface" role="status">
          <LoaderCircle className="loading-spinner" size={22} />
          Loading recipe...
        </div>
      </section>
    );
  }

  if (detail.status !== "ready") {
    const message =
      detail.status === "not-found"
        ? "This recipe is not in the demo collection."
        : "We could not load this recipe. Please try again.";
    return (
      <section className="detail-content">
        <Link className="detail-back" to="/recipes">
          <ArrowLeft size={15} /> Back to suggestions
        </Link>
        <div className="detail-state surface" role="alert">
          <h1>Recipe unavailable</h1>
          <p>{message}</p>
          <Link className="text-link" to="/recipes">
            Return to your shortlist
          </Link>
        </div>
      </section>
    );
  }

  const { recipe } = detail;
  const isSaved = savedRecipeIds.includes(recipe.id);
  return (
    <section className="detail-content">
      <Link className="detail-back" to="/recipes">
        <ArrowLeft size={15} /> Back to suggestions
      </Link>
      <div className="detail-hero">
        <div className="detail-image">
          <img src={recipe.imageUrl} alt={recipe.title} />
        </div>
        <div className="detail-copy">
          <div className="eyebrow">
            <Sparkles size={14} /> Recipe details
          </div>
          <h1 className="page-title">{recipe.title}</h1>
          <p className="detail-description">{recipe.description}</p>
          {recipe.id.startsWith("generated-") && (
            <p className="detail-generated-warning">
              AI-generated recipe: check all ingredients and instructions for
              dietary suitability and food safety before cooking.
            </p>
          )}
          <div className="detail-stats">
            <div className="detail-stat">
              <span>Prep</span>
              <strong>{recipe.prepTimeMinutes} min</strong>
            </div>
            <div className="detail-stat">
              <span>Cook</span>
              <strong>{recipe.cookTimeMinutes} min</strong>
            </div>
            <div className="detail-stat">
              <span>Total</span>
              <strong>
                {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
              </strong>
            </div>
            <div className="detail-stat">
              <span>Difficulty</span>
              <strong>{recipe.difficulty}</strong>
            </div>
          </div>
          <div className="detail-diets" aria-label="Dietary tags">
            {recipe.dietaryTags.map((tag) => (
              <span className="diet-tag" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <button
            className={`save-recipe-button${isSaved ? " saved" : ""}`}
            type="button"
            aria-disabled={savedRecipesLoading || savedRecipesLoadFailed || isUpdatingSavedRecipes}
            onClick={() => void (
              isSaved
                ? removeSavedRecipe(recipe.id)
                : setRecipeApproval(recipe.id, "approved", recipe)
            )}
          >
            {isSaved ? <Check size={15} /> : <Bookmark size={15} />}
            {isSaved ? "Unsave" : "Save"}
          </button>
          {savedRecipesError && <p className="error-message" role="alert">{savedRecipesError}</p>}
          {savedRecipesLoadFailed && <button type="button" onClick={retrySavedRecipes}>Retry loading saved recipes</button>}
        </div>
      </div>

      <div className="detail-columns">
        <section
          className="surface detail-panel"
          aria-labelledby="ingredients-heading"
        >
          <h2 id="ingredients-heading">Ingredients</h2>
          <ul className="ingredient-quantity-list">
            {recipe.ingredients.map((ingredient) => (
              <li key={ingredient.name}>
                <span>{ingredient.name}</span>
                <strong>{ingredient.quantity}</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="method-panel" aria-labelledby="method-heading">
          <h2 className="method-heading" id="method-heading">
            Let's make it
          </h2>
          <ol className="instruction-list">
            {recipe.instructions.map((instruction, index) => (
              <li key={instruction}>
                <span className="step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <p>{instruction}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <AiAssistantPanel
        key={recipe.id}
        recipe={recipe}
        dietaryPreferences={dietaryPreferences}
      />
    </section>
  );
}
