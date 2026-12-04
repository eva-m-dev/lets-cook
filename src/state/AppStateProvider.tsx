import { useEffect, useMemo, useState, type PropsWithChildren } from "react";
import type { DietaryPreference, Recipe, RecipeMatch } from "../types/recipe";
import {
  readStoredValue,
  writeStoredValue,
} from "../services/storage/localStorage";
import { executeRecipeSearchWorkflow } from "../services/ai/recipeSearchWorkflow";
import { aiMode } from "../services/ai";
import { cloudSavedRecipes } from "../services/api/aws/savedRecipes";
import { recipeApi } from "../services/api";
import type { RecipeApprovalStatus } from "../types/workflow";
import { AppStateContext, type AppState } from "./appStateContext";
import { defaultIngredients } from "./pantryDefaults";

const pantryKey = "pantrypilot.pantry.v1";
const preferenceKey = "pantrypilot.preferences.v1";
const savedRecipesKey = "pantrypilot.saved-recipes.v1";
const recipeApprovalsKey = "pantrypilot.recipe-approvals.v1";
const generatedRecipesKey = "pantrypilot.generated-recipes.v1";
const useCloudRecipes = import.meta.env.VITE_API_MODE === "aws";
function mergeGeneratedRecipeCache(
  current: Record<string, Recipe>,
  recipes: RecipeMatch[],
): Record<string, Recipe> {
  const generatedRecipes = recipes.filter((recipe) =>
    recipe.id.startsWith("generated-"),
  );
  return generatedRecipes.length
    ? {
        ...current,
        ...Object.fromEntries(
          generatedRecipes.map((recipe) => [recipe.id, recipe]),
        ),
      }
    : current;
}

export function AppStateProvider({ children }: PropsWithChildren) {
  const [ingredients, setIngredients] = useState(() =>
    readStoredValue<string[]>(pantryKey, defaultIngredients),
  );
  const [dietaryPreferences, setDietaryPreferences] = useState<
    DietaryPreference[]
  >(() => readStoredValue(preferenceKey, []));
  const [savedRecipeIds, setSavedRecipeIds] = useState<string[]>(() =>
    useCloudRecipes ? [] : readStoredValue(savedRecipesKey, []),
  );
  const [recipeApprovalStatuses, setRecipeApprovalStatuses] = useState<
    Record<string, RecipeApprovalStatus>
  >(() => useCloudRecipes ? {} : readStoredValue(recipeApprovalsKey, {}));
  const [generatedRecipeCache, setGeneratedRecipeCache] = useState<
    Record<string, Recipe>
  >(() => useCloudRecipes ? {} : readStoredValue(generatedRecipesKey, {}));
  const [savedRecipesLoading, setSavedRecipesLoading] = useState(useCloudRecipes);
  const [savedRecipesError, setSavedRecipesError] = useState<string | null>(null);
  const [savedRecipesLoadFailed, setSavedRecipesLoadFailed] = useState(false);
  const [savedRecipesLoadAttempt, setSavedRecipesLoadAttempt] = useState(0);
  const [isUpdatingSavedRecipes, setIsUpdatingSavedRecipes] = useState(false);
  const [matches, setMatches] = useState<RecipeMatch[]>([]);
  const [hasMoreRecipes, setHasMoreRecipes] = useState(false);
  const [isLoadingMoreRecipes, setIsLoadingMoreRecipes] = useState(false);
  const [moreRecipesError, setMoreRecipesError] = useState<string | null>(null);
  const [recommendationExplanations, setRecommendationExplanations] = useState<
    Record<string, string>
  >({});
  const [searchActivity, setSearchActivity] =
    useState<AppState["searchActivity"]>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!useCloudRecipes) return;
    let active = true;
    cloudSavedRecipes.list().then((recipes) => {
      if (!active) return;
      setSavedRecipeIds(recipes.map((recipe) => recipe.id));
      setGeneratedRecipeCache((current) => ({
        ...current,
        ...Object.fromEntries(recipes.map((recipe) => [recipe.id, recipe])),
      }));
      setSavedRecipesLoadFailed(false);
    }).catch((failure: unknown) => {
      if (active) {
        setSavedRecipesLoadFailed(true);
        setSavedRecipesError(failure instanceof Error ? failure.message : "Could not load saved recipes.");
      }
    }).finally(() => {
      if (active) setSavedRecipesLoading(false);
    });
    return () => { active = false; };
  }, [savedRecipesLoadAttempt]);

  const value = useMemo<AppState>(
    () => ({
      ingredients,
      dietaryPreferences,
      savedRecipeIds,
      savedRecipesLoading,
      savedRecipesError,
      savedRecipesLoadFailed,
      isUpdatingSavedRecipes,
      retrySavedRecipes() {
        if (!useCloudRecipes || savedRecipesLoading) return;
        setSavedRecipesError(null);
        setSavedRecipesLoading(true);
        setSavedRecipesLoadAttempt((current) => current + 1);
      },
      recipeApprovalStatuses,
      generatedRecipeCache,
      matches,
      hasMoreRecipes,
      isLoadingMoreRecipes,
      moreRecipesError,
      recommendationExplanations,
      searchActivity,
      isSearching,
      error,
      addIngredients(newIngredients) {
        const nextIngredients = [...ingredients];
        const seen = new Set(
          ingredients.map((item) => item.toLocaleLowerCase()),
        );
        for (const ingredient of newIngredients) {
          const cleanIngredient = ingredient.trim();
          const key = cleanIngredient.toLocaleLowerCase();
          if (!cleanIngredient || seen.has(key)) continue;
          seen.add(key);
          nextIngredients.push(cleanIngredient);
        }
        if (nextIngredients.length === ingredients.length) return;
        setIngredients(nextIngredients);
        writeStoredValue(pantryKey, nextIngredients);
      },
      removeIngredient(ingredient) {
        const nextIngredients = ingredients.filter(
          (item) => item !== ingredient,
        );
        setIngredients(nextIngredients);
        writeStoredValue(pantryKey, nextIngredients);
      },
      togglePreference(preference) {
        const nextPreferences = dietaryPreferences.includes(preference)
          ? dietaryPreferences.filter((item) => item !== preference)
          : [...dietaryPreferences, preference];
        setDietaryPreferences(nextPreferences);
        writeStoredValue(preferenceKey, nextPreferences);
      },
      saveRecipe(recipeId) {
        if (useCloudRecipes) {
          setSavedRecipesError("Use the recipe's Save button to save it to your account.");
          return;
        }
        if (recipeApprovalStatuses[recipeId] !== "approved") return;
        if (savedRecipeIds.includes(recipeId)) return;
        const nextSavedRecipeIds = [...savedRecipeIds, recipeId];
        setSavedRecipeIds(nextSavedRecipeIds);
        writeStoredValue(savedRecipesKey, nextSavedRecipeIds);
      },
      async removeSavedRecipe(recipeId) {
        if (useCloudRecipes) {
          if (isUpdatingSavedRecipes || savedRecipesLoading || savedRecipesLoadFailed) return;
          setIsUpdatingSavedRecipes(true);
          setSavedRecipesError(null);
          try {
            await cloudSavedRecipes.remove(recipeId);
            setSavedRecipeIds((current) => current.filter((id) => id !== recipeId));
          } catch (failure) {
            setSavedRecipesError(failure instanceof Error ? failure.message : "Could not remove the saved recipe.");
          } finally {
            setIsUpdatingSavedRecipes(false);
          }
          return;
        }
        const nextSavedRecipeIds = savedRecipeIds.filter(
          (id) => id !== recipeId,
        );
        setSavedRecipeIds(nextSavedRecipeIds);
        writeStoredValue(savedRecipesKey, nextSavedRecipeIds);
      },
      async setRecipeApproval(recipeId, status, recipe) {
        if (useCloudRecipes) {
          if (isUpdatingSavedRecipes || savedRecipesLoading || savedRecipesLoadFailed) return;
          setIsUpdatingSavedRecipes(true);
          setSavedRecipesError(null);
          try {
            if (status === "approved") {
              const fullRecipe = recipe ?? generatedRecipeCache[recipeId] ??
                matches.find((item) => item.id === recipeId) ?? await recipeApi.getRecipeById(recipeId);
              if (!fullRecipe) throw new Error("The recipe could not be found.");
              await cloudSavedRecipes.save(fullRecipe);
              setSavedRecipeIds((current) => current.includes(recipeId) ? current : [...current, recipeId]);
              setGeneratedRecipeCache((current) => ({ ...current, [recipeId]: fullRecipe }));
            } else {
              await cloudSavedRecipes.remove(recipeId);
              setSavedRecipeIds((current) => current.filter((id) => id !== recipeId));
            }
            setRecipeApprovalStatuses((current) => ({ ...current, [recipeId]: status }));
          } catch (failure) {
            setSavedRecipesError(failure instanceof Error ? failure.message : "Could not update the saved recipe.");
          } finally {
            setIsUpdatingSavedRecipes(false);
          }
          return;
        }
        const nextApprovals = { ...recipeApprovalStatuses, [recipeId]: status };
        setRecipeApprovalStatuses(nextApprovals);
        writeStoredValue(recipeApprovalsKey, nextApprovals);
        const isSaved = savedRecipeIds.includes(recipeId);
        if (status === "approved" && !isSaved) {
          const nextSavedRecipeIds = [...savedRecipeIds, recipeId];
          setSavedRecipeIds(nextSavedRecipeIds);
          writeStoredValue(savedRecipesKey, nextSavedRecipeIds);
        }
        if (status === "rejected" && isSaved) {
          const nextSavedRecipeIds = savedRecipeIds.filter(
            (id) => id !== recipeId,
          );
          setSavedRecipeIds(nextSavedRecipeIds);
          writeStoredValue(savedRecipesKey, nextSavedRecipeIds);
        }
      },
      async findRecipes() {
        setIsSearching(true);
        setError(null);
        setMoreRecipesError(null);
        setHasMoreRecipes(false);
        setSearchActivity(null);
        try {
          const result = await executeRecipeSearchWorkflow({
            ingredients,
            dietaryPreferences,
          });
          setMatches(result.recommendations);
          if (useCloudRecipes) {
            setGeneratedRecipeCache((current) => mergeGeneratedRecipeCache(current, result.recommendations));
          } else {
            const nextRecipeCache = mergeGeneratedRecipeCache(generatedRecipeCache, result.recommendations);
            if (nextRecipeCache !== generatedRecipeCache) {
              setGeneratedRecipeCache(nextRecipeCache);
              writeStoredValue(generatedRecipesKey, nextRecipeCache);
            }
          }
          setHasMoreRecipes(result.hasMoreRecommendations);
          setRecommendationExplanations(result.explanations);
          setSearchActivity(result.activity);
        } catch (error) {
          setError(
            aiMode === "ollama" && error instanceof Error
              ? error.message
              : "We could not load recipes just now. Please try again.",
          );
        } finally {
          setIsSearching(false);
        }
      },
      async loadMoreRecipes() {
        if (!hasMoreRecipes || isLoadingMoreRecipes) return;
        setIsLoadingMoreRecipes(true);
        setMoreRecipesError(null);
        try {
          const result = await executeRecipeSearchWorkflow(
            { ingredients, dietaryPreferences },
            matches.map((recipe) => recipe.id),
            matches.map((recipe) => recipe.title),
          );
          if (!result.recommendations.length) {
            setHasMoreRecipes(false);
            return;
          }
          setMatches((current) => {
            const currentIds = new Set(current.map((recipe) => recipe.id));
            return [
              ...current,
              ...result.recommendations.filter(
                (recipe) => !currentIds.has(recipe.id),
              ),
            ];
          });
          if (useCloudRecipes) {
            setGeneratedRecipeCache((current) => mergeGeneratedRecipeCache(current, result.recommendations));
          } else {
            const nextRecipeCache = mergeGeneratedRecipeCache(generatedRecipeCache, result.recommendations);
            if (nextRecipeCache !== generatedRecipeCache) {
              setGeneratedRecipeCache(nextRecipeCache);
              writeStoredValue(generatedRecipesKey, nextRecipeCache);
            }
          }
          setRecommendationExplanations((current) => ({
            ...current,
            ...result.explanations,
          }));
          setSearchActivity(result.activity);
          setHasMoreRecipes(result.hasMoreRecommendations);
        } catch (error) {
          setMoreRecipesError(
            aiMode === "ollama" && error instanceof Error
              ? error.message
              : "We could not load more recipes. Please try again.",
          );
        } finally {
          setIsLoadingMoreRecipes(false);
        }
      },
    }),
    [
      ingredients,
      dietaryPreferences,
      savedRecipeIds,
      savedRecipesLoading,
      savedRecipesError,
      savedRecipesLoadFailed,
      isUpdatingSavedRecipes,
      recipeApprovalStatuses,
      generatedRecipeCache,
      matches,
      hasMoreRecipes,
      isLoadingMoreRecipes,
      moreRecipesError,
      recommendationExplanations,
      searchActivity,
      isSearching,
      error,
    ],
  );

  return (
    <AppStateContext.Provider value={value}>
      {children}
    </AppStateContext.Provider>
  );
}
