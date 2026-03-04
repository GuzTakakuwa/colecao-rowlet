# Rowlet Collection Tracker - Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a digital album to track a Rowlet Pokemon TCG card collection, viewable from phone or desktop.

**Architecture:** React SPA (Vite) with a static JSON catalog of all Rowlet cards fetched from TCGdex API. Cards the user owns appear in color; unowned cards appear grayscale. Data persists in localStorage with JSON export/import for cross-device sync. Deployed free on Vercel as a PWA.

**Tech Stack:** React 18, Vite, CSS (plain), TCGdex API (build-time only), localStorage, Vercel

**Design Doc:** `docs/plans/2026-03-04-rowlet-collection-tracker-design.md`

---

## Project Structure

```
src/
  components/
    App.jsx
    App.css
    TabBar.jsx
    TabBar.css
    CardGrid.jsx
    CardGrid.css
    CardThumbnail.jsx
    CardThumbnail.css
    CardModal.jsx
    CardModal.css
    ProgressBar.jsx
    ProgressBar.css
    ImportExport.jsx
    ImportExport.css
  hooks/
    useCollection.js
  data/
    rowlet-catalog.json
  main.jsx
  index.css
scripts/
  fetch-catalog.mjs
public/
  manifest.json
index.html
vite.config.js
package.json
```

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/index.css`

**Step 1: Initialize Vite + React project**

```bash
cd "/c/Users/Gustavo/OneDrive/Documentos/Coleção Rowlet"
npm create vite@latest . -- --template react
```

Accept overwrite prompts if any.

**Step 2: Install dependencies**

```bash
npm install
```

**Step 3: Install test dependencies**

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

**Step 4: Configure Vitest in vite.config.js**

Update `vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
  },
})
```

**Step 5: Create test setup file**

Create `src/test-setup.js`:

```js
import '@testing-library/jest-dom'
```

**Step 6: Add test script to package.json**

Add to `"scripts"` in `package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

**Step 7: Verify setup**

```bash
npm run dev
```

Expected: Vite dev server starts, default React page loads.

**Step 8: Clean up default files**

- Delete `src/App.css`, `src/assets/` folder
- Replace `src/App.jsx` with a placeholder:

```jsx
function App() {
  return <h1>Colecao Rowlet</h1>
}
export default App
```

- Replace `src/index.css` with empty file (will add styles later)

**Step 9: Initialize git and commit**

```bash
git init
git add .
git commit -m "chore: scaffold Vite + React project with Vitest"
```

---

### Task 2: Fetch Card Catalog from TCGdex API

**Files:**
- Create: `scripts/fetch-catalog.mjs`
- Create: `src/data/rowlet-catalog.json`

**Context:** TCGdex API provides Rowlet cards per language:
- English (25 cards): `https://api.tcgdex.net/v2/en/cards?name=Rowlet`
- Portuguese (14 cards): `https://api.tcgdex.net/v2/pt/cards?name=Rowlet`
- Japanese: uses different set IDs, need to search by dexId or explore sets

Image URL pattern: `https://assets.tcgdex.net/{lang}/{series}/{set}/{localId}/high.webp`

**Step 1: Write the catalog fetch script**

Create `scripts/fetch-catalog.mjs`:

```js
// Fetches all Rowlet cards from TCGdex API for EN, PT, JA
// and builds a static catalog JSON file.

const LANGUAGES = [
  { code: 'en', label: 'English', searchName: 'Rowlet' },
  { code: 'pt', label: 'PT-BR', searchName: 'Rowlet' },
  { code: 'ja', label: 'Japanese', searchName: 'モクロー' },
]

async function fetchCardsForLanguage(lang) {
  const url = `https://api.tcgdex.net/v2/${lang.code}/cards?name=${encodeURIComponent(lang.searchName)}`
  console.log(`Fetching ${lang.label}: ${url}`)
  const res = await fetch(url)
  if (!res.ok) {
    console.warn(`Failed to fetch ${lang.label}: ${res.status}`)
    return []
  }
  const cards = await res.json()
  if (!Array.isArray(cards)) return []

  // Fetch full details for each card to get set name, rarity, etc.
  const detailed = []
  for (const card of cards) {
    try {
      const detailUrl = `https://api.tcgdex.net/v2/${lang.code}/cards/${card.id}`
      const detailRes = await fetch(detailUrl)
      if (detailRes.ok) {
        const detail = await detailRes.json()
        detailed.push({
          id: `${lang.code}-${card.id}`,
          apiId: card.id,
          name: card.name || lang.searchName,
          set: detail.set?.name || 'Unknown Set',
          setId: detail.set?.id || '',
          number: card.localId || '',
          language: lang.code,
          rarity: detail.rarity || 'Unknown',
          imageUrl: card.image ? `${card.image}/high.webp` : null,
          hp: detail.hp || null,
          types: detail.types || [],
        })
      }
      // Small delay to be polite to the API
      await new Promise(r => setTimeout(r, 200))
    } catch (err) {
      console.warn(`Failed to fetch detail for ${card.id}:`, err.message)
    }
  }
  return detailed
}

async function main() {
  const allCards = []

  for (const lang of LANGUAGES) {
    const cards = await fetchCardsForLanguage(lang)
    console.log(`  Found ${cards.length} ${lang.label} cards`)
    allCards.push(...cards)
  }

  // Sort by language, then by set, then by number
  allCards.sort((a, b) => {
    if (a.language !== b.language) return a.language.localeCompare(b.language)
    if (a.set !== b.set) return a.set.localeCompare(b.set)
    return a.number.localeCompare(b.number, undefined, { numeric: true })
  })

  const outputPath = new URL('../src/data/rowlet-catalog.json', import.meta.url)
  const { writeFileSync, mkdirSync } = await import('fs')
  const { dirname } = await import('path')
  const { fileURLToPath } = await import('url')
  const outFile = fileURLToPath(outputPath)
  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, JSON.stringify(allCards, null, 2))

  console.log(`\nCatalog saved: ${allCards.length} total cards`)
  console.log(`  EN: ${allCards.filter(c => c.language === 'en').length}`)
  console.log(`  PT: ${allCards.filter(c => c.language === 'pt').length}`)
  console.log(`  JA: ${allCards.filter(c => c.language === 'ja').length}`)
}

main().catch(console.error)
```

**Step 2: Run the script**

```bash
node scripts/fetch-catalog.mjs
```

Expected: Creates `src/data/rowlet-catalog.json` with all Rowlet cards across languages.

**Step 3: Verify the catalog**

Check the generated file has reasonable data. If Japanese returns 0, that's expected (TCGdex may not have full JA coverage for Rowlet). We can manually add Japanese-exclusive cards later.

**Step 4: Add script to package.json**

Add to `"scripts"`:

```json
"fetch-catalog": "node scripts/fetch-catalog.mjs"
```

**Step 5: Commit**

```bash
git add scripts/ src/data/ package.json
git commit -m "feat: add catalog fetch script, generate Rowlet card catalog from TCGdex"
```

---

### Task 3: useCollection Hook (localStorage)

**Files:**
- Create: `src/hooks/useCollection.js`
- Create: `src/hooks/useCollection.test.js`

**Step 1: Write the failing test**

Create `src/hooks/useCollection.test.js`:

```js
import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { useCollection } from './useCollection'

describe('useCollection', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts with empty collection', () => {
    const { result } = renderHook(() => useCollection())
    expect(result.current.ownedIds).toEqual(new Set())
  })

  it('adds a card to collection', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
  })

  it('removes a card from collection', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    act(() => result.current.toggleOwned('en-sm1-9'))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(false)
  })

  it('persists to localStorage', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))

    const stored = JSON.parse(localStorage.getItem('rowlet-collection'))
    expect(stored).toContain('en-sm1-9')
  })

  it('loads from localStorage on mount', () => {
    localStorage.setItem('rowlet-collection', JSON.stringify(['en-sm1-9', 'pt-sm1-9']))
    const { result } = renderHook(() => useCollection())
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
    expect(result.current.ownedIds.has('pt-sm1-9')).toBe(true)
  })

  it('exports collection as JSON string', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    const json = result.current.exportCollection()
    expect(JSON.parse(json)).toContain('en-sm1-9')
  })

  it('imports collection from JSON string', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.importCollection(JSON.stringify(['en-sm1-9', 'pt-sm1-9'])))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
    expect(result.current.ownedIds.has('pt-sm1-9')).toBe(true)
  })
})
```

**Step 2: Run test to verify it fails**

```bash
npx vitest run src/hooks/useCollection.test.js
```

Expected: FAIL — module not found.

**Step 3: Write the implementation**

Create `src/hooks/useCollection.js`:

```js
import { useState, useCallback } from 'react'

const STORAGE_KEY = 'rowlet-collection'

function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? new Set(JSON.parse(stored)) : new Set()
  } catch {
    return new Set()
  }
}

function saveToStorage(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]))
}

export function useCollection() {
  const [ownedIds, setOwnedIds] = useState(() => loadFromStorage())

  const toggleOwned = useCallback((cardId) => {
    setOwnedIds((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) {
        next.delete(cardId)
      } else {
        next.add(cardId)
      }
      saveToStorage(next)
      return next
    })
  }, [])

  const exportCollection = useCallback(() => {
    return JSON.stringify([...ownedIds])
  }, [ownedIds])

  const importCollection = useCallback((jsonString) => {
    try {
      const ids = JSON.parse(jsonString)
      if (Array.isArray(ids)) {
        const next = new Set(ids)
        setOwnedIds(next)
        saveToStorage(next)
      }
    } catch {
      console.error('Invalid collection JSON')
    }
  }, [])

  return { ownedIds, toggleOwned, exportCollection, importCollection }
}
```

**Step 4: Run tests to verify they pass**

```bash
npx vitest run src/hooks/useCollection.test.js
```

Expected: All 7 tests PASS.

**Step 5: Commit**

```bash
git add src/hooks/
git commit -m "feat: add useCollection hook with localStorage persistence"
```

---

### Task 4: TabBar Component

**Files:**
- Create: `src/components/TabBar.jsx`
- Create: `src/components/TabBar.css`

**Step 1: Write the component**

Create `src/components/TabBar.jsx`:

```jsx
import './TabBar.css'

const TABS = [
  { id: 'all', label: 'Todas' },
  { id: 'pt', label: 'PT-BR' },
  { id: 'en', label: 'English' },
  { id: 'ja', label: '日本語' },
]

export function TabBar({ activeTab, onTabChange }) {
  return (
    <nav className="tab-bar">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onTabChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  )
}
```

**Step 2: Write the styles**

Create `src/components/TabBar.css`:

```css
.tab-bar {
  display: flex;
  gap: 0;
  border-bottom: 2px solid #e0e0e0;
  margin-bottom: 1rem;
  overflow-x: auto;
}

.tab-btn {
  flex: 1;
  padding: 0.75rem 1rem;
  border: none;
  background: none;
  cursor: pointer;
  font-size: 0.95rem;
  font-weight: 500;
  color: #666;
  border-bottom: 3px solid transparent;
  transition: all 0.2s;
  white-space: nowrap;
}

.tab-btn:hover {
  color: #333;
  background: #f5f5f5;
}

.tab-btn.active {
  color: #2e7d32;
  border-bottom-color: #2e7d32;
  font-weight: 700;
}
```

**Step 3: Commit**

```bash
git add src/components/TabBar.*
git commit -m "feat: add TabBar component with language tabs"
```

---

### Task 5: ProgressBar Component

**Files:**
- Create: `src/components/ProgressBar.jsx`
- Create: `src/components/ProgressBar.css`

**Step 1: Write the component**

Create `src/components/ProgressBar.jsx`:

```jsx
import './ProgressBar.css'

export function ProgressBar({ owned, total }) {
  const pct = total > 0 ? Math.round((owned / total) * 100) : 0

  return (
    <div className="progress-container">
      <div className="progress-text">
        {owned}/{total} cartas ({pct}%)
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
```

**Step 2: Write the styles**

Create `src/components/ProgressBar.css`:

```css
.progress-container {
  margin-bottom: 1.5rem;
}

.progress-text {
  font-size: 0.9rem;
  color: #555;
  margin-bottom: 0.4rem;
  font-weight: 500;
}

.progress-track {
  width: 100%;
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #66bb6a, #2e7d32);
  border-radius: 4px;
  transition: width 0.3s ease;
}
```

**Step 3: Commit**

```bash
git add src/components/ProgressBar.*
git commit -m "feat: add ProgressBar component"
```

---

### Task 6: CardThumbnail Component

**Files:**
- Create: `src/components/CardThumbnail.jsx`
- Create: `src/components/CardThumbnail.css`

**Step 1: Write the component**

Create `src/components/CardThumbnail.jsx`:

```jsx
import './CardThumbnail.css'

const FLAG = { en: '🇺🇸', pt: '🇧🇷', ja: '🇯🇵' }

export function CardThumbnail({ card, owned, onClick }) {
  return (
    <button
      className={`card-thumb ${owned ? 'owned' : 'unowned'}`}
      onClick={() => onClick(card)}
      title={`${card.name} - ${card.set} #${card.number}`}
    >
      {card.imageUrl ? (
        <img
          src={card.imageUrl}
          alt={`${card.name} ${card.set} #${card.number}`}
          loading="lazy"
        />
      ) : (
        <div className="card-placeholder">
          <span>{card.name}</span>
          <span>#{card.number}</span>
        </div>
      )}
      <span className="card-flag">{FLAG[card.language] || '🌐'}</span>
      {owned && <span className="card-check">✓</span>}
    </button>
  )
}
```

**Step 2: Write the styles**

Create `src/components/CardThumbnail.css`:

```css
.card-thumb {
  position: relative;
  border: none;
  background: none;
  padding: 0;
  cursor: pointer;
  border-radius: 8px;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  aspect-ratio: 63/88; /* standard card ratio */
}

.card-thumb:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.card-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  border-radius: 8px;
}

.card-thumb.unowned img {
  filter: grayscale(100%);
  opacity: 0.6;
}

.card-thumb.owned img {
  filter: none;
  opacity: 1;
}

.card-placeholder {
  width: 100%;
  height: 100%;
  background: #ddd;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  color: #888;
  border-radius: 8px;
}

.card-flag {
  position: absolute;
  bottom: 4px;
  left: 4px;
  font-size: 0.9rem;
  background: rgba(255, 255, 255, 0.85);
  border-radius: 4px;
  padding: 1px 4px;
  line-height: 1;
}

.card-check {
  position: absolute;
  top: 4px;
  right: 4px;
  background: #2e7d32;
  color: white;
  font-size: 0.7rem;
  font-weight: bold;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-thumb.unowned .card-placeholder {
  filter: grayscale(100%);
  opacity: 0.5;
}
```

**Step 3: Commit**

```bash
git add src/components/CardThumbnail.*
git commit -m "feat: add CardThumbnail with grayscale/color states"
```

---

### Task 7: CardGrid Component

**Files:**
- Create: `src/components/CardGrid.jsx`
- Create: `src/components/CardGrid.css`

**Step 1: Write the component**

Create `src/components/CardGrid.jsx`:

```jsx
import { CardThumbnail } from './CardThumbnail'
import './CardGrid.css'

export function CardGrid({ cards, ownedIds, onCardClick }) {
  if (cards.length === 0) {
    return <p className="grid-empty">Nenhuma carta encontrada nesta categoria.</p>
  }

  return (
    <div className="card-grid">
      {cards.map((card) => (
        <CardThumbnail
          key={card.id}
          card={card}
          owned={ownedIds.has(card.id)}
          onClick={onCardClick}
        />
      ))}
    </div>
  )
}
```

**Step 2: Write the styles**

Create `src/components/CardGrid.css`:

```css
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  padding-bottom: 2rem;
}

.grid-empty {
  text-align: center;
  color: #888;
  padding: 2rem;
  font-style: italic;
}

@media (min-width: 768px) {
  .card-grid {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 16px;
  }
}
```

**Step 3: Commit**

```bash
git add src/components/CardGrid.*
git commit -m "feat: add responsive CardGrid component"
```

---

### Task 8: CardModal Component

**Files:**
- Create: `src/components/CardModal.jsx`
- Create: `src/components/CardModal.css`

**Step 1: Write the component**

Create `src/components/CardModal.jsx`:

```jsx
import './CardModal.css'

const LANG_LABEL = { en: 'English', pt: 'PT-BR', ja: '日本語' }

export function CardModal({ card, owned, onToggle, onClose }) {
  if (!card) return null

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        {card.imageUrl ? (
          <img
            src={card.imageUrl}
            alt={`${card.name} ${card.set} #${card.number}`}
            className="modal-image"
          />
        ) : (
          <div className="modal-no-image">Sem imagem</div>
        )}

        <div className="modal-info">
          <h2>{card.name}</h2>
          <p className="modal-set">{card.set} #{card.number}</p>
          <p className="modal-detail">
            <span className="modal-lang">{LANG_LABEL[card.language] || card.language}</span>
            {card.rarity && <span className="modal-rarity">{card.rarity}</span>}
          </p>

          <button
            className={`modal-toggle ${owned ? 'owned' : ''}`}
            onClick={() => onToggle(card.id)}
          >
            {owned ? '✓ Tenho esta carta' : '+ Adicionar a colecao'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

**Step 2: Write the styles**

Create `src/components/CardModal.css`:

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
  padding: 1rem;
}

.modal-content {
  background: white;
  border-radius: 12px;
  max-width: 360px;
  width: 100%;
  overflow: hidden;
  position: relative;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.modal-close {
  position: absolute;
  top: 8px;
  right: 8px;
  background: rgba(0, 0, 0, 0.5);
  color: white;
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  font-size: 1rem;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-close:hover {
  background: rgba(0, 0, 0, 0.7);
}

.modal-image {
  width: 100%;
  display: block;
}

.modal-no-image {
  width: 100%;
  aspect-ratio: 63/88;
  background: #eee;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #aaa;
}

.modal-info {
  padding: 1rem;
}

.modal-info h2 {
  margin: 0 0 0.25rem;
  font-size: 1.2rem;
}

.modal-set {
  color: #666;
  margin: 0 0 0.5rem;
  font-size: 0.9rem;
}

.modal-detail {
  display: flex;
  gap: 0.5rem;
  margin: 0 0 1rem;
}

.modal-lang,
.modal-rarity {
  background: #f0f0f0;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.8rem;
  color: #555;
}

.modal-toggle {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #2e7d32;
  background: white;
  color: #2e7d32;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.modal-toggle:hover {
  background: #e8f5e9;
}

.modal-toggle.owned {
  background: #2e7d32;
  color: white;
}

.modal-toggle.owned:hover {
  background: #1b5e20;
}
```

**Step 3: Commit**

```bash
git add src/components/CardModal.*
git commit -m "feat: add CardModal with toggle owned/unowned"
```

---

### Task 9: ImportExport Component

**Files:**
- Create: `src/components/ImportExport.jsx`
- Create: `src/components/ImportExport.css`

**Step 1: Write the component**

Create `src/components/ImportExport.jsx`:

```jsx
import { useRef } from 'react'
import './ImportExport.css'

export function ImportExport({ onExport, onImport }) {
  const fileRef = useRef(null)

  function handleExport() {
    const json = onExport()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rowlet-collection.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onImport(ev.target.result)
    }
    reader.readAsText(file)
    // Reset input so same file can be re-imported
    e.target.value = ''
  }

  return (
    <div className="import-export">
      <button className="ie-btn export-btn" onClick={handleExport}>
        Exportar Colecao
      </button>
      <button className="ie-btn import-btn" onClick={() => fileRef.current?.click()}>
        Importar Colecao
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        style={{ display: 'none' }}
      />
    </div>
  )
}
```

**Step 2: Write the styles**

Create `src/components/ImportExport.css`:

```css
.import-export {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
  padding: 1rem 0;
  border-top: 1px solid #e0e0e0;
  margin-top: 1rem;
}

.ie-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ccc;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.85rem;
  color: #555;
  transition: all 0.2s;
}

.ie-btn:hover {
  background: #f5f5f5;
  border-color: #999;
}

.export-btn {
  border-color: #2e7d32;
  color: #2e7d32;
}

.export-btn:hover {
  background: #e8f5e9;
}
```

**Step 3: Commit**

```bash
git add src/components/ImportExport.*
git commit -m "feat: add ImportExport component for JSON collection sync"
```

---

### Task 10: App Component — Wire Everything Together

**Files:**
- Modify: `src/App.jsx` (replace entirely)
- Create: `src/components/App.css`

**Step 1: Write the App component**

Replace `src/App.jsx`:

```jsx
import { useState, useMemo } from 'react'
import { TabBar } from './components/TabBar'
import { ProgressBar } from './components/ProgressBar'
import { CardGrid } from './components/CardGrid'
import { CardModal } from './components/CardModal'
import { ImportExport } from './components/ImportExport'
import { useCollection } from './hooks/useCollection'
import catalog from './data/rowlet-catalog.json'
import './components/App.css'

function App() {
  const [activeTab, setActiveTab] = useState('all')
  const [selectedCard, setSelectedCard] = useState(null)
  const { ownedIds, toggleOwned, exportCollection, importCollection } = useCollection()

  const filteredCards = useMemo(() => {
    if (activeTab === 'all') return catalog
    return catalog.filter((c) => c.language === activeTab)
  }, [activeTab])

  const ownedCount = useMemo(() => {
    return filteredCards.filter((c) => ownedIds.has(c.id)).length
  }, [filteredCards, ownedIds])

  return (
    <div className="app">
      <header className="app-header">
        <h1>Colecao Rowlet</h1>
        <p className="app-subtitle">Album Pokemon TCG</p>
      </header>

      <TabBar activeTab={activeTab} onTabChange={setActiveTab} />
      <ProgressBar owned={ownedCount} total={filteredCards.length} />

      <CardGrid
        cards={filteredCards}
        ownedIds={ownedIds}
        onCardClick={setSelectedCard}
      />

      <CardModal
        card={selectedCard}
        owned={selectedCard ? ownedIds.has(selectedCard.id) : false}
        onToggle={toggleOwned}
        onClose={() => setSelectedCard(null)}
      />

      <ImportExport
        onExport={exportCollection}
        onImport={importCollection}
      />
    </div>
  )
}

export default App
```

**Step 2: Write the App styles**

Create `src/components/App.css`:

```css
.app {
  max-width: 960px;
  margin: 0 auto;
  padding: 1rem;
  min-height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.app-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.app-header h1 {
  margin: 0;
  font-size: 1.8rem;
  color: #2e7d32;
}

.app-subtitle {
  margin: 0.25rem 0 0;
  color: #888;
  font-size: 0.9rem;
}
```

**Step 3: Write global styles**

Replace `src/index.css`:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: #fafafa;
  color: #333;
  -webkit-font-smoothing: antialiased;
}
```

**Step 4: Verify in browser**

```bash
npm run dev
```

Expected: App loads with tabs, card grid (grayscale), progress bar. Clicking a card opens modal. Toggling ownership works and persists on refresh.

**Step 5: Commit**

```bash
git add src/
git commit -m "feat: wire up App with all components, complete album UI"
```

---

### Task 11: PWA Setup

**Files:**
- Create: `public/manifest.json`
- Create: `src/sw.js` (via vite-plugin-pwa or manual)
- Modify: `index.html` (add manifest link)
- Modify: `vite.config.js` (add PWA plugin)

**Step 1: Install PWA plugin**

```bash
npm install -D vite-plugin-pwa
```

**Step 2: Configure PWA in vite.config.js**

Update `vite.config.js`:

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Colecao Rowlet - Album Pokemon TCG',
        short_name: 'Rowlet TCG',
        description: 'Album digital para rastrear colecao de cartas Pokemon TCG do Rowlet',
        theme_color: '#2e7d32',
        background_color: '#fafafa',
        display: 'standalone',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test-setup.js',
  },
})
```

**Step 3: Create placeholder icons**

Generate simple green circle icons for now (can replace with Rowlet art later). Use a simple canvas script or provide placeholder PNGs.

Create a quick script to generate placeholder icons:

```bash
node -e "
const { createCanvas } = require('canvas');
// If canvas not available, just create placeholder files
const fs = require('fs');
// Create minimal valid PNG (1x1 green pixel as placeholder)
// Users should replace these with proper Rowlet icons
const placeholder = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
fs.writeFileSync('public/icon-192.png', placeholder);
fs.writeFileSync('public/icon-512.png', placeholder);
console.log('Placeholder icons created');
"
```

Note: Replace these with proper Rowlet-themed icons before deploying.

**Step 4: Verify PWA**

```bash
npm run build
npm run preview
```

Expected: Build succeeds. In Chrome DevTools > Application > Manifest, the PWA manifest appears.

**Step 5: Commit**

```bash
git add public/ vite.config.js package.json package-lock.json
git commit -m "feat: add PWA support with manifest and service worker"
```

---

### Task 12: Final Testing and Polish

**Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All tests pass.

**Step 2: Test responsive layout**

Open dev server, test at:
- Desktop (1280px+): 5-6 cards per row
- Tablet (768px): 4-5 cards per row
- Mobile (375px): 2-3 cards per row

**Step 3: Test full flow**

1. Open app, see all cards in grayscale
2. Click a card, modal opens
3. Click "Adicionar a colecao" — card turns colorful, progress updates
4. Switch tabs, verify filtering works
5. Export JSON, clear localStorage, import JSON — collection restored
6. Refresh page — collection persists

**Step 4: Build for production**

```bash
npm run build
```

Expected: Build succeeds, dist/ folder created.

**Step 5: Final commit**

```bash
git add .
git commit -m "chore: final polish and production build verification"
```

---

### Task 13: Deploy to Vercel

**Step 1: Install Vercel CLI**

```bash
npm install -g vercel
```

**Step 2: Deploy**

```bash
vercel --prod
```

Follow the prompts to link to a Vercel account and deploy.

Expected: App is live at a public URL, accessible from phone and computer.

**Step 3: Commit Vercel config if generated**

```bash
git add .vercel/ vercel.json 2>/dev/null
git commit -m "chore: add Vercel deployment config"
```
