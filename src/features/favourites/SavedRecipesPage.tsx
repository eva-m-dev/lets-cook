import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  Clock3,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { recipeApi } from "../../services/api";
import { useAppState } from "../../state/appStateContext";
import type { Recipe } from "../../types/recipe";

export function SavedRecipesPage() {
  const { savedRecipeIds, removeSavedRecipe, generatedRecipeCache, savedRecipesLoading,
    savedRecipesError, savedRecipesLoadFailed, retrySavedRecipes, isUpdatingSavedRecipes } =
    useAppState();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(savedRecipeIds.length > 0);
  const [error, setError] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    if (!savedRecipeIds.length) {
      setRecipes([]);
      setIsLoading(false);
      setError(false);
      return () => {
        active = false;
      };
    }

    setIsLoading(true);
    setError(false);
    Promise.all(
      savedRecipeIds.map((recipeId) =>
        generatedRecipeCache[recipeId]
          ? Promise.resolve(generatedRecipeCache[recipeId])
          : recipeApi.getRecipeById(recipeId),
      ),
    )
      .then((results) => {
        if (active)
          setRecipes(
            results.filter((recipe): recipe is Recipe => recipe !== null),
          );
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [savedRecipeIds, generatedRecipeCache]);

  return (
    <section className="page-content">
      <div className="eyebrow">
        <Bookmark size={14} /> Your little cookbook
      </div>
      <h1 className="page-title" ref={headingRef} tabIndex={-1}>Saved for later.</h1>
      <p className="visually-hidden" role="status" aria-atomic="true">
        {savedRecipeIds.length} saved {savedRecipeIds.length === 1 ? "recipe" : "recipes"}
      </p>
      <p className="page-intro">
        Recipes you want to come back to, all in one place.
      </p>

      {savedRecipesError && !savedRecipesLoadFailed && (
        <p className="error-message" role="alert">{savedRecipesError}</p>
      )}
      {isLoading || savedRecipesLoading ? (
        <div className="loading-state" role="status">
          <LoaderCircle className="loading-spinner" size={23} />
          Loading your saved recipes...
        </div>
      ) : error || savedRecipesLoadFailed ? (
        <div className="empty-results surface" role="alert">
          <h2>Your cookbook didn't open</h2>
          <p>{savedRecipesError ?? "We could not load your saved recipes. Please try again."}</p>
          {savedRecipesLoadFailed && <button type="button" onClick={retrySavedRecipes}>Retry loading saved recipes</button>}
        </div>
      ) : !recipes.length ? (
        <div className="empty-results surface saved-empty">
          <Bookmark size={25} />
          <h2>Nothing saved just yet</h2>
          <p>When a recipe catches your eye, save it here for another day.</p>
          <Link className="text-link" to="/recipes">
            Browse recipe ideas <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div className="recipes-grid saved-recipes-grid">
          {recipes.map((recipe) => (
            <article className="recipe-card" key={recipe.id}>
              <div className="recipe-photo">
                <img src={recipe.imageUrl} alt={recipe.title} loading="lazy" />
              </div>
              <div className="recipe-body">
                <h2 className="recipe-title">{recipe.title}</h2>
                <p className="recipe-description">{recipe.description}</p>
                <div className="recipe-meta">
                  <span>
                    <Clock3 size={13} />{" "}
                    {recipe.prepTimeMinutes + recipe.cookTimeMinutes} min
                  </span>
                  <span>{recipe.difficulty}</span>
                </div>
                <div className="saved-card-actions">
                  <Link
                    className="recipe-open-link"
                    to={`/recipes/${recipe.id}`}
                  >
                    Open recipe<span className="visually-hidden"> {recipe.title}</span> <ArrowRight size={14} />
                  </Link>
                  <button
                    className="remove-saved-button"
                    type="button"
                    disabled={isUpdatingSavedRecipes}
                    aria-label={`Remove ${recipe.title} from saved recipes`}
                    onClick={() => {
                      headingRef.current?.focus();
                      void removeSavedRecipe(recipe.id);
                    }}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
