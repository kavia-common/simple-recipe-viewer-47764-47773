import React, { useEffect, useMemo, useState } from 'react';
import './App.css';
import './index.css';
import { fetchRecipesWithFallback } from './services/dataService';
import { MOCK_RECIPES } from './data/mockRecipes';

// Ocean Professional theme tokens
const THEME = {
  primary: '#2563EB',
  secondary: '#F59E0B',
  success: '#F59E0B',
  error: '#EF4444',
  background: '#f9fafb',
  surface: '#ffffff',
  text: '#111827',
};

// Simple utility to join class names
function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

// PUBLIC_INTERFACE
function App() {
  /**
   * This is the main Recipe Browser application.
   * It provides:
   * - Header with title and subtle gradient
   * - Search to filter recipes by name or ingredients
   * - Responsive grid of recipe cards
   * - Detail view for a selected recipe with back button
   * - Loading and error states
   * - Theming per "Ocean Professional"
   */
  const [recipes, setRecipes] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  // load data with backend fallback
  useEffect(() => {
    let mounted = true;
    setStatus('loading');
    fetchRecipesWithFallback()
      .then((data) => {
        if (!mounted) return;
        setRecipes(data);
        setStatus('success');
      })
      .catch((e) => {
        // Even if fetch fails, we already fallback to mock; this is a safety net.
        if (!mounted) return;
        setError(e?.message || 'Failed to load recipes.');
        // Use mock recipes to ensure UI remains functional
        setRecipes(MOCK_RECIPES);
        setStatus('error');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recipes;
    return recipes.filter((r) => {
      const inName = r.title.toLowerCase().includes(q);
      const inDesc = r.description?.toLowerCase().includes(q);
      const inTags = (r.tags || []).some((t) => t.toLowerCase().includes(q));
      const inIngredients = (r.ingredients || [])
        .join(' ')
        .toLowerCase()
        .includes(q);
      return inName || inDesc || inTags || inIngredients;
    });
  }, [recipes, query]);

  const onRetry = () => {
    setStatus('loading');
    setError('');
    fetchRecipesWithFallback(true)
      .then((data) => {
        setRecipes(data);
        setStatus('success');
      })
      .catch((e) => {
        setError(e?.message || 'Failed to load recipes.');
        setRecipes(MOCK_RECIPES);
        setStatus('error');
      });
  };

  return (
    <div className="App" style={{ background: THEME.background, color: THEME.text }}>
      <Header />

      <main className="container">
        {!selected ? (
          <>
            <SearchBar
              value={query}
              onChange={setQuery}
              placeholder="Search recipes by name, ingredient, or tag..."
            />

            {status === 'loading' && <LoadingState />}

            {status === 'error' && (
              <InlineError message={error} onRetry={onRetry} />
            )}

            {filtered.length === 0 && status !== 'loading' ? (
              <EmptyState query={query} />
            ) : (
              <RecipeGrid>
                {filtered.map((r) => (
                  <RecipeCard key={r.id} recipe={r} onSelect={() => setSelected(r)} />
                ))}
              </RecipeGrid>
            )}
          </>
        ) : (
          <RecipeDetail recipe={selected} onBack={() => setSelected(null)} />
        )}
      </main>

      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header
      aria-label="App header"
      style={{
        background: `linear-gradient(135deg, rgba(37, 99, 235, 0.08), rgba(15, 23, 42, 0.02))`,
        borderBottom: '1px solid rgba(17, 24, 39, 0.06)',
      }}
      className="o-header"
    >
      <div className="container o-header__inner">
        <div className="o-brand">
          <span className="o-brand__logo" aria-hidden>🍳</span>
          <h1 className="o-brand__title">Ocean Recipes</h1>
        </div>
        <span className="o-badge">Modern • Minimal • Tasty</span>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="o-footer" aria-label="Footer">
      <div className="container o-footer__inner">
        <span>© {new Date().getFullYear()} Ocean Recipes</span>
        <span className="o-dot">•</span>
        <span>Crafted with React</span>
      </div>
    </footer>
  );
}

function SearchBar({ value, onChange, placeholder }) {
  return (
    <section className="o-section">
      <div className="o-search">
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Search recipes"
          className="o-input"
        />
        <span className="o-search__icon" aria-hidden>🔎</span>
      </div>
    </section>
  );
}

function RecipeGrid({ children }) {
  return <section className="o-grid">{children}</section>;
}

function Tag({ text }) {
  return (
    <span className="o-tag" style={{ color: THEME.primary, background: 'rgba(37,99,235,0.06)' }}>
      {text}
    </span>
  );
}

function RecipeCard({ recipe, onSelect }) {
  return (
    <article className="o-card" onClick={onSelect} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onSelect()}>
      <div className="o-card__media">
        <img src={recipe.image} alt={recipe.title} />
      </div>
      <div className="o-card__body">
        <h3 className="o-card__title">{recipe.title}</h3>
        {recipe.description && <p className="o-card__desc">{recipe.description}</p>}
        <div className="o-card__tags">
          {(recipe.tags || []).map((t) => <Tag key={t} text={t} />)}
        </div>
      </div>
    </article>
  );
}

function LoadingState() {
  return (
    <div className="o-state o-state--loading" role="status" aria-live="polite">
      <div className="o-skeleton-grid">
        {Array.from({ length: 6 }).map((_, i) => (
          <div className="o-skeleton-card" key={i} />
        ))}
      </div>
      <p className="o-state__text">Loading recipes...</p>
    </div>
  );
}

function EmptyState({ query }) {
  return (
    <div className="o-state">
      <p className="o-state__text">
        {query
          ? `No recipes found for "${query}". Try a different search.`
          : 'No recipes available.'}
      </p>
    </div>
  );
}

function InlineError({ message, onRetry }) {
  return (
    <div className="o-inline-error" role="alert">
      <span className="o-inline-error__icon" aria-hidden>⚠️</span>
      <span className="o-inline-error__text">{message}</span>
      <button className="o-btn o-btn--secondary" onClick={onRetry}>Retry</button>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h2 className="o-section__title">{children}</h2>;
}

function Section({ title, children }) {
  return (
    <section className="o-section">
      {title && <SectionTitle>{title}</SectionTitle>}
      {children}
    </section>
  );
}

function List({ items }) {
  return (
    <ul className="o-list">
      {items.map((it, idx) => (
        <li key={`${idx}-${it.slice(0, 8)}`} className="o-list__item">
          {it}
        </li>
      ))}
    </ul>
  );
}

function BackButton({ onClick }) {
  return (
    <button className="o-btn" onClick={onClick} aria-label="Go back to recipe list">
      ← Back
    </button>
  );
}

function RecipeDetail({ recipe, onBack }) {
  return (
    <article className="o-detail">
      <div className="o-detail__hero">
        <img src={recipe.image} alt={recipe.title} />
        <div className="o-detail__overlay" />
        <div className="o-detail__hero-text">
          <BackButton onClick={onBack} />
          <h2 className="o-detail__title">{recipe.title}</h2>
          <div className="o-card__tags">
            {(recipe.tags || []).map((t) => <Tag key={t} text={t} />)}
          </div>
        </div>
      </div>

      <div className="o-detail__content">
        {recipe.description && (
          <Section title="About this recipe">
            <p className="o-detail__desc">{recipe.description}</p>
          </Section>
        )}

        <div className="o-detail__grid">
          <Section title="Ingredients">
            <List items={recipe.ingredients || []} />
          </Section>

          <Section title="Steps">
            <ol className="o-steps">
              {(recipe.steps || []).map((s, idx) => (
                <li key={idx} className="o-steps__item">
                  <span className="o-steps__index" style={{ background: THEME.primary, color: '#fff' }}>{idx + 1}</span>
                  <span className="o-steps__text">{s}</span>
                </li>
              ))}
            </ol>
          </Section>
        </div>
      </div>
    </article>
  );
}

export default App;
