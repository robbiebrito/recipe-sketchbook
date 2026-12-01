import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const catalog = [
  { slug: 'pudim', title: 'Pudim de baunilha' },
  { slug: 'sorvete-de-morango', title: 'Sorvete de morango' },
  { slug: 'panqueca-japonesa-com-morango', title: 'Suflê de Morango' },
  { slug: 'bolo-de-banana', title: 'Bolo de banana' },
  { slug: 'mochi-de-sorvete', title: 'Mochi de sorvete' },
]

const artwork = import.meta.glob<string>('../assets/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
})

const artworkFilenames: Partial<Record<string, string>> = {
  'sorvete-de-morango': 'ice_cream',
  'panqueca-japonesa-com-morango': 'pancake_strawberry',
}

function RecipeArtwork({ slug, className }: { slug: string; className?: string }) {
  const filename = artworkFilenames[slug] ?? slug
  const src = artwork[`../assets/${filename}.png`]
  return src
    ? <img className={className} src={src} alt="" />
    : <span className={`artwork-placeholder ${className ?? ''}`}>Arte em breve</span>
}

type Recipe = {
  title: string
  category: string
  servings: number
  yield_label?: string | null
  source_url?: string | null
  ingredients: string[]
  preview_ingredients: string[]
  steps: string[]
}

type BookSession = {
  favorites: string[]
  ingredients: string[]
}

function normalizeSearch(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

function isNarrowScreen() {
  return window.matchMedia('(max-width: 44rem)').matches
}

function App() {
  const [selected, setSelected] = useState<(typeof catalog)[number]>()
  const [confirmed, setConfirmed] = useState(false)
  const catalogButton = useRef<HTMLButtonElement>(null)
  const recipePanel = useRef<HTMLElement>(null)
  const restoreCatalogFocus = useRef(false)
  const [recipe, setRecipe] = useState<Recipe>()
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [session, setSession] = useState<BookSession>()
  const [sessionError, setSessionError] = useState('')
  const [saving, setSaving] = useState(false)
  const [ingredientDraft, setIngredientDraft] = useState('')
  const [ingredientError, setIngredientError] = useState('')
  const [largerText, setLargerText] = useState(false)
  const ingredientsDialog = useRef<HTMLDialogElement>(null)
  const ingredientListDialog = useRef<HTMLDialogElement>(null)
  const settingsDialog = useRef<HTMLDialogElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)

  const favorites = session?.favorites ?? []
  const savedIngredients = session?.ingredients ?? []
  const hasIngredients = savedIngredients.length > 0
  const previewIngredients = savedIngredients.slice(0, 5)
  const results = catalog.filter(entry =>
    normalizeSearch(entry.title).includes(normalizeSearch(query)) &&
    (!onlyFavorites || favorites.includes(entry.slug)),
  )

  async function loadSession() {
    setSessionError('')
    try {
      const response = await fetch('/api/session')
      if (!response.ok) throw new Error()
      setSession(await response.json())
    } catch {
      setSessionError('Não foi possível carregar sua sessão.')
    }
  }

  useEffect(() => {
    void loadSession()
  }, [])

  async function updateSession(path: string, data: object) {
    setSaving(true)
    try {
      const response = await fetch(`/api/session/${path}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!response.ok) throw new Error()
      setSession(await response.json())
      return true
    } catch {
      return false
    } finally {
      setSaving(false)
    }
  }

  async function toggleFavorite(slug: string) {
    setSessionError('')
    if (!await updateSession(`favorites/${slug}`, { favorite: !favorites.includes(slug) })) {
      setSessionError('Não foi possível atualizar o favorito. Tente novamente.')
    }
  }

  function editIngredients() {
    setIngredientDraft(session?.ingredients.join('\n') ?? '')
    setIngredientError('')
    ingredientsDialog.current?.showModal()
  }

  function closePreview() {
    setConfirmed(false)
    setFailed(false)
    setRecipe(undefined)
    setSelected(undefined)
  }

  function showCatalogResults() {
    if (isNarrowScreen()) closePreview()
    else setConfirmed(false)
  }

  useEffect(() => {
    if (selected && document.activeElement !== searchInput.current) {
      recipePanel.current?.focus({ preventScroll: isNarrowScreen() })
      if (isNarrowScreen()) recipePanel.current?.scrollIntoView({ block: 'start' })
    }
    else if (restoreCatalogFocus.current) {
      catalogButton.current?.focus()
      restoreCatalogFocus.current = false
    }
  }, [selected, confirmed])

  useEffect(() => {
    if (!selected || recipe) return
    const slug = selected.slug
    const controller = new AbortController()
    async function loadRecipe() {
      try {
        const response = await fetch(`/api/recipes/${slug}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Falha ao consultar a receita')
        const data: Recipe = await response.json()
        if (!controller.signal.aborted) setRecipe(data)
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    void loadRecipe()
    return () => controller.abort()
  }, [attempt, selected, recipe])

  return (
    <main className={`notebook${largerText ? ' notebook--larger-text' : ''}${hasIngredients ? ' notebook--with-note' : ''}`}>
      <header className="masthead">
        <h1>Recipe Sketchbook</h1>
        <nav className="book-nav" aria-label="Opções do caderno">
          <label className="nav-search">
            <span aria-hidden="true" className="search-icon" />
            <input ref={searchInput} type="search" aria-label="Buscar receitas" placeholder="Buscar receitas"
              value={query} onChange={event => {
                setQuery(event.target.value)
                showCatalogResults()
              }} />
          </label>
          <button aria-label="Favoritos" title="Favoritos" aria-pressed={onlyFavorites} onClick={() => {
            setOnlyFavorites(!onlyFavorites)
            showCatalogResults()
          }}><span aria-hidden="true">★</span></button>
          <button aria-label="Meus ingredientes" title="Meus ingredientes" disabled={!session || saving}
            onClick={() => {
              if (isNarrowScreen()) ingredientListDialog.current?.showModal()
              else editIngredients()
            }}><span aria-hidden="true">☷</span></button>
          <button aria-label="Configurações" title="Configurações"
            onClick={() => settingsDialog.current?.showModal()}><span aria-hidden="true">⚙</span></button>
        </nav>
      </header>
      {sessionError && (
        <div className="session-notice">
          <span role="alert">{sessionError}</span>
          {!session && <button onClick={() => void loadSession()}>Tentar novamente</button>}
        </div>
      )}
      <dialog ref={ingredientsDialog} className="book-dialog" aria-labelledby="ingredients-dialog-title">
        <h2 id="ingredients-dialog-title">Meus ingredientes</h2>
        <form onSubmit={async event => {
          event.preventDefault()
          const ingredients = ingredientDraft.split(/\r?\n/).map(item => item.trim()).filter(Boolean)
          if (ingredients.length > 100 || ingredients.some(item => item.length > 100)) {
            setIngredientError('Use até 100 ingredientes e até 100 caracteres por linha.')
            return
          }
          setIngredientError('')
          if (await updateSession('ingredients', { ingredients })) {
            ingredientsDialog.current?.close()
            if (isNarrowScreen()) ingredientListDialog.current?.showModal()
          } else setIngredientError('Não foi possível salvar a lista. Tente novamente.')
        }}>
          <label htmlFor="ingredient-draft">Digite um ingrediente por linha.</label>
          <textarea id="ingredient-draft" rows={7} value={ingredientDraft}
            onChange={event => setIngredientDraft(event.target.value)} disabled={saving} />
          {ingredientError && <p role="alert">{ingredientError}</p>}
          <div className="recipe-footer dialog-actions">
            <button type="button" className="text-button" onClick={() => ingredientsDialog.current?.close()}>Cancelar</button>
            <button type="submit" disabled={saving}>Salvar lista</button>
          </div>
        </form>
      </dialog>
      <dialog ref={ingredientListDialog} className="book-dialog ingredient-list-dialog" aria-labelledby="ingredient-list-title">
        <h2 id="ingredient-list-title">Meus ingredientes</h2>
        {hasIngredients ? (
          <ul>{savedIngredients.map(ingredient => <li key={ingredient}>{ingredient}</li>)}</ul>
        ) : <p>Sua lista está vazia.</p>}
        <div className="recipe-footer dialog-actions">
          <button type="button" className="text-button" disabled={saving} onClick={() => {
            ingredientListDialog.current?.close()
            editIngredients()
          }}>{hasIngredients ? 'Editar lista' : 'Adicionar ingredientes'}</button>
          <button type="button" onClick={() => ingredientListDialog.current?.close()}>Fechar</button>
        </div>
      </dialog>
      <dialog ref={settingsDialog} className="book-dialog" aria-labelledby="settings-title">
        <h2 id="settings-title">Configurações</h2>
        <label><input type="checkbox" checked={largerText}
          onChange={event => setLargerText(event.target.checked)} /> Texto maior no livro</label>
        <form method="dialog" className="recipe-footer"><button>Fechar</button></form>
      </dialog>
      <div className="book-workspace">
      <div className={selected ? 'spread spread--recipe-selected' : 'spread'}>
        <section hidden={confirmed} className="book-page book-page--left catalog-page" aria-labelledby="catalog-title">
          <h2 id="catalog-title">{onlyFavorites ? 'Favoritos' : 'Receitas'}</h2>
          {onlyFavorites && (
            <button className="text-button catalog-back" onClick={() => {
              setOnlyFavorites(false)
              setQuery('')
            }}>Voltar às receitas</button>
          )}
          {results.length === 0 && <p>{query.trim() ? 'Nenhuma receita encontrada.' : 'Nenhuma receita favoritada ainda.'}</p>}
          <ul className="catalog-grid">
            {results.map(entry => (
              <li key={entry.slug} className="catalog-entry">
                <button className="recipe-card" aria-pressed={selected === entry}
                  onClick={event => {
                    if (selected === entry) {
                      recipePanel.current?.focus()
                      return
                    }
                    catalogButton.current = event.currentTarget
                    setFailed(false)
                    setRecipe(undefined)
                    setSelected(entry)
                  }}>
                  <RecipeArtwork slug={entry.slug} />
                  <span>{entry.title}</span>
                </button>
                {favorites.includes(entry.slug) && (
                  <span className="catalog-star" role="img" aria-label="Favorita">★</span>
                )}
              </li>
            ))}
          </ul>
        </section>
        {confirmed && selected && recipe ? (
          <>
            <section ref={recipePanel} tabIndex={-1} className="book-page book-page--left" aria-labelledby="full-recipe-title">
              <header className="recipe-header">
                <div>
                  <h2 id="full-recipe-title">{recipe.title}</h2>
                  <p className="category">
                    {recipe.category} · {recipe.yield_label ?? `${recipe.servings} porções${selected.slug === 'pudim' ? ' pequenas' : ''}`}
                  </p>
                </div>
                <RecipeArtwork slug={selected.slug} className="recipe-illustration" />
              </header>
              <section className="recipe-sheet ingredients-sheet" aria-labelledby="ingredients-title">
                <h3 id="ingredients-title">Ingredientes</h3>
                <ul>{recipe.ingredients.map(ingredient => <li key={ingredient}>{ingredient}</li>)}</ul>
              </section>
            </section>
            <section className="book-page book-page--right recipe-page" aria-labelledby="prep-title">
              <div className="recipe-content recipe-sheet preparation-sheet" tabIndex={0}>
                <h2 id="prep-title">Modo de preparo</h2>
                <ol>{recipe.steps.map(step => <li key={step}>{step}</li>)}</ol>
                {recipe.source_url && (
                  <p><a href={recipe.source_url} target="_blank" rel="noreferrer">Receita original · Just One Cookbook</a></p>
                )}
              </div>
              <footer className="recipe-footer">
                <button onClick={() => setConfirmed(false)}>Voltar à prévia</button>
              </footer>
            </section>
          </>
        ) : selected ? (
          <section key={selected.slug} ref={recipePanel} tabIndex={-1} className="book-page book-page--right recipe-page"
            aria-labelledby="recipe-title">
            <div className="recipe-content preview-content" tabIndex={0}>
              <header className="recipe-preview">
                <h2 id="recipe-title">{recipe?.title ?? selected.title}</h2>
                <RecipeArtwork slug={selected.slug} className="preview-illustration" />
              </header>
              {recipe ? (
                <section className="preview-card" aria-labelledby="preview-ingredients-title">
                  <h3 id="preview-ingredients-title">Ingredientes</h3>
                  <ul className="preview-ingredients">{recipe.preview_ingredients.map(ingredient => <li key={ingredient}>{ingredient}</li>)}</ul>
                </section>
              ) : failed ? (
                <>
                  <p role="alert">Não foi possível carregar a receita.</p>
                  <button onClick={() => {
                    setFailed(false)
                    setAttempt(previous => previous + 1)
                  }}>Tentar novamente</button>
                </>
              ) : <p role="status">Carregando receita…</p>}
            </div>
            <footer className="recipe-footer preview-footer">
              <button type="button" className="text-button preview-favorite" disabled={!session || saving}
                onClick={() => void toggleFavorite(selected.slug)}>
                {favorites.includes(selected.slug) ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
              </button>
              <button className="text-button" onClick={() => {
                restoreCatalogFocus.current = true
                closePreview()
              }}><span className="desktop-close-label">Fechar prévia</span><span className="mobile-close-label">Voltar às receitas</span></button>
              <button className="confirm-button" disabled={!recipe} onClick={() => setConfirmed(true)}>Confirmar</button>
            </footer>
          </section>
        ) : (
          <div className="book-page book-page--right book-page--blank" aria-hidden="true" />
        )}
      </div>
      {hasIngredients && (
        <aside className="ingredients-note" aria-labelledby="ingredients-note-title">
          <h2 id="ingredients-note-title">Meus ingredientes</h2>
          <ul>{previewIngredients.map(ingredient => <li key={ingredient} title={ingredient}>{ingredient}</li>)}</ul>
          <div className="note-actions">
            <button className="text-button" disabled={saving} onClick={editIngredients}>Editar lista</button>
            {savedIngredients.length > previewIngredients.length && (
              <button className="text-button" onClick={() => ingredientListDialog.current?.showModal()}>
                Mostrar mais
              </button>
            )}
          </div>
        </aside>
      )}
      </div>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
