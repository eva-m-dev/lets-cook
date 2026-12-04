import { useEffect, useRef } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import {
  Bookmark,
  ChefHat,
  CookingPot,
  Search,
  ShoppingBasket,
} from "lucide-react";
import { PantryPage } from "./features/pantry/PantryPage";
import { RecipesPage } from "./features/recipes/RecipesPage";
import { RecipeDetailPage } from "./features/recipes/RecipeDetailPage";
import { SavedRecipesPage } from "./features/favourites/SavedRecipesPage";
import { aiProviderLabel } from "./services/ai";

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const pageTitle = pathname === "/saved"
      ? "Saved recipes"
      : pathname === "/recipes"
        ? "Find recipes"
        : pathname.startsWith("/recipes/")
          ? "Recipe details"
          : "My ingredients";
    document.title = `${pageTitle} | Lets Cook`;
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      mainRef.current?.focus();
    }
  }, [pathname]);

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to main content
      </a>
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="letscook home">
          <span className="brand-mark">
            <ChefHat size={20} strokeWidth={2.2} />
          </span>
          <span>
            lets<span className="brand-light">cook</span>
          </span>
        </NavLink>
        <nav className="top-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <ShoppingBasket size={18} /> <span>My ingredients</span>
          </NavLink>
          <NavLink
            to="/recipes"
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Search size={18} /> <span>Find recipes</span>
          </NavLink>
          <NavLink
            to="/saved"
            className={({ isActive }) => `nav-item${isActive ? " active" : ""}`}
          >
            <Bookmark size={18} /> <span>Saved recipes</span>
          </NavLink>
        </nav>
        <div className="demo-badge">
          <span /> {aiProviderLabel}
        </div>
      </header>
      <main className="main-area" id="main-content" ref={mainRef} tabIndex={-1}>
        <Routes>
          <Route path="/" element={<PantryPage />} />
          <Route path="/recipes" element={<RecipesPage />} />
          <Route path="/recipes/:recipeId" element={<RecipeDetailPage />} />
          <Route path="/saved" element={<SavedRecipesPage />} />
          <Route path="*" element={<PantryPage />} />
        </Routes>
        <footer className="page-footer">
          <CookingPot size={14} /> Let's find a recipe for what you have.
        </footer>
      </main>
    </div>
  );
}
