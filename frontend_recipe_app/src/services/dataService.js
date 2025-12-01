import { MOCK_RECIPES } from '../data/mockRecipes';

/**
 * Resolve API base URL from env vars.
 */
function resolveApiBase() {
  const base = process.env.REACT_APP_API_BASE || process.env.REACT_APP_BACKEND_URL;
  if (!base) return null;
  try {
    // basic validation
    const url = new URL(base);
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

/**
 * Attempt to fetch recipes from a backend if configured.
 * Falls back to local mock data on any error or if env is missing.
 * @param {boolean} forceNetwork - when true, will try network again even after previous failure.
 * @returns {Promise<Array>}
 */
export async function fetchRecipesWithFallback(forceNetwork = false) {
  const apiBase = resolveApiBase();

  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/recipes`, {
        headers: { 'Accept': 'application/json' },
      });
      if (!res.ok) throw new Error(`Backend returned ${res.status}`);
      const data = await res.json();
      // normalize minimal shape with safe defaults
      if (Array.isArray(data) && data.length) {
        return data.map(normalizeRecipe);
      }
      // if backend is empty, still show something
      return MOCK_RECIPES;
    } catch (e) {
      // Fall through to mock data
      return MOCK_RECIPES;
    }
  }

  // No backend configured, use mock data
  return Promise.resolve(MOCK_RECIPES);
}

function normalizeRecipe(r) {
  return {
    id: r.id ?? String(Math.random()).slice(2),
    title: r.title ?? 'Untitled Recipe',
    description: r.description ?? '',
    image: r.image ?? 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=1600&auto=format&fit=crop',
    tags: r.tags ?? [],
    ingredients: r.ingredients ?? [],
    steps: r.steps ?? [],
  };
}
