import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Lightbulb, LoaderCircle, Plus, X } from "lucide-react";
import { useAppState } from "../../state/appStateContext";
import { defaultIngredients, starterIngredients } from "../../state/pantryDefaults";
import type { DietaryPreference } from "../../types/recipe";

const preferences: DietaryPreference[] = [
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
];
const maxIngredientInputLength = 200;
const allowedIngredientCharacters = /^[\p{L}\p{M}\p{N}\s,.'’()/&+-]+$/u;

export function PantryPage() {
  const {
    ingredients,
    dietaryPreferences,
    addIngredients,
    removeIngredient,
    togglePreference,
    findRecipes,
    isSearching,
    error,
  } = useAppState();
  const [ingredientName, setIngredientName] = useState("");
  const [ingredientError, setIngredientError] = useState<string | null>(null);
  const ingredientInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const suggestions = [...new Set([...starterIngredients, ...defaultIngredients])].filter(
    (starter) =>
      !ingredients.some(
        (ingredient) =>
          ingredient.toLocaleLowerCase() === starter.toLocaleLowerCase(),
      ),
  );

  function handleAddIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/[\p{L}\p{N}]/u.test(ingredientName)) {
      setIngredientError("Enter at least one ingredient.");
      return;
    }
    if (ingredientName.length > maxIngredientInputLength) {
      setIngredientError(`Use no more than ${maxIngredientInputLength} characters.`);
      return;
    }
    if (!allowedIngredientCharacters.test(ingredientName)) {
      setIngredientError(
        "Use letters, numbers, spaces, commas, apostrophes, hyphens, periods, slashes, parentheses, & or +.",
      );
      return;
    }
    addIngredients(ingredientName.split(/[\s,]+/));
    setIngredientName("");
    setIngredientError(null);
    ingredientInput.current?.focus();
  }

  async function handleFindRecipes() {
    if (isSearching || ingredients.length === 0) return;
    await findRecipes();
    navigate("/recipes");
  }

  return (
    <section className="page-content pantry-page">
      <header className="pantry-intro">
        <h1 className="page-title">Lets cook with what's in your kitchen!</h1>
        <h2 className="page-subtitle">
          No need to search endlessly for recipes!
        </h2>
        <p className="page-intro">
          From a nearly empty fridge to a delicious meal, discover what you can
          cook with what you already have. Simply enter the ingredients you have,
          and let this AI chef create personalized recipes.
        </p>
      </header>

      <div className="pantry-layout">
        <section
          className="surface pantry-card"
          aria-labelledby="pantry-heading"
        >
          <div className="section-heading">
            <h2 id="pantry-heading">Your ingredients</h2>
            <span className="count-label" role="status" aria-atomic="true">
              {ingredients.length} {ingredients.length === 1 ? "ingredient" : "ingredients"}
            </span>
          </div>
          <div className="ingredient-list">
            {ingredients.length ? (
              ingredients.map((ingredient) => (
                <span className="ingredient-chip" key={ingredient}>
                  {ingredient}
                  <button
                    className="chip-remove"
                    type="button"
                    aria-label={`Remove ${ingredient}`}
                    onClick={() => {
                      removeIngredient(ingredient);
                      ingredientInput.current?.focus();
                    }}
                  >
                    <X size={13} />
                  </button>
                </span>
              ))
            ) : (
              <span className="empty-pantry">
                No ingredients yet. Add an ingredient to get started.
              </span>
            )}
          </div>

          <label className="ingredient-input-label" htmlFor="ingredient-input">
            Add an ingredient
          </label>
          <form className="ingredient-form" onSubmit={handleAddIngredient}>
            <div className="input-wrap">
              <input
                className="text-input"
                id="ingredient-input"
                ref={ingredientInput}
                aria-invalid={ingredientError ? true : undefined}
                aria-describedby={ingredientError
                  ? "ingredient-input-tip ingredient-input-error"
                  : "ingredient-input-tip"}
                placeholder="Try 'eggs, tomatoes' or 'eggs tomatoes'"
                maxLength={maxIngredientInputLength}
                value={ingredientName}
                onChange={(event) => {
                  setIngredientName(event.target.value);
                  setIngredientError(null);
                }}
              />
            </div>
            <button
              className="icon-button"
              type="submit"
              aria-label="Add ingredient"
            >
              <Plus size={19} />
            </button>
          </form>
          {ingredientError && (
            <p className="error-message" id="ingredient-input-error" role="alert">
              {ingredientError}
            </p>
          )}
          <p className="ingredient-tip" id="ingredient-input-tip">
            <Lightbulb size={15} aria-hidden="true" />
            Start with a few ingredients you already have.
          </p>

          {suggestions.length > 0 && (
            <div className="suggestion-section">
              <p className="suggestion-label">
                Optional ingredients, select to add
              </p>
              <div className="suggestion-list">
                {suggestions.map((ingredient) => (
                  <button
                    className="suggestion-chip"
                    type="button"
                    aria-label={`Add ${ingredient}`}
                    key={ingredient}
                    onClick={() => {
                      addIngredients([ingredient]);
                      ingredientInput.current?.focus();
                    }}
                  >
                    <Plus size={13} />
                    {ingredient}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="divider" />
          <fieldset style={{ padding: 0, border: 0, margin: 0 }}>
            <legend className="diet-heading">Any dietary preferences?</legend>
            <div className="diet-options">
              {preferences.map((preference) => (
                <label className="diet-option" key={preference}>
                  <input
                    type="checkbox"
                    checked={dietaryPreferences.includes(preference)}
                    onChange={() => togglePreference(preference)}
                  />
                  <span>{preference}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <button
            className="search-button"
            type="button"
            onClick={handleFindRecipes}
            disabled={ingredients.length === 0}
            aria-disabled={isSearching}
          >
            {isSearching ? (
              <>
                <LoaderCircle className="loading-spinner" size={17} /> Finding
                your recipes...
              </>
            ) : (
              <>
                Find recipes <ArrowRight size={17} />
              </>
            )}
          </button>
          <p className="visually-hidden" role="status">
            {isSearching ? "Finding your recipes..." : ""}
          </p>
        </section>
      </div>
    </section>
  );
}
