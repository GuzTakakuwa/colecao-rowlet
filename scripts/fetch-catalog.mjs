// Fetches all Rowlet cards from TCGdex API for EN, PT
// and builds a static catalog JSON file.
// NOTE: Japanese (JA) cards are manually curated in the catalog
// because TCGdex has no Japanese card data. JA cards are preserved
// when re-running this script.

const LANGUAGES = [
  { code: 'en', label: 'English', searchName: 'Rowlet' },
  { code: 'pt', label: 'PT-BR', searchName: 'Rowlet' },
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

  // Preserve manually curated JA cards from existing catalog
  const outputPath = new URL('../src/data/rowlet-catalog.json', import.meta.url)
  const { writeFileSync, mkdirSync, readFileSync, existsSync } = await import('fs')
  const { dirname } = await import('path')
  const { fileURLToPath } = await import('url')
  const outFile = fileURLToPath(outputPath)

  if (existsSync(outFile)) {
    try {
      const existing = JSON.parse(readFileSync(outFile, 'utf-8'))
      const jaCards = existing.filter(c => c.language === 'ja')
      console.log(`  Preserving ${jaCards.length} manually curated JA cards`)
      allCards.push(...jaCards)
    } catch (err) {
      console.warn('Could not read existing catalog for JA cards:', err.message)
    }
  }

  // Sort by language, then by set, then by number
  allCards.sort((a, b) => {
    if (a.language !== b.language) return a.language.localeCompare(b.language)
    if (a.set !== b.set) return a.set.localeCompare(b.set)
    return a.number.localeCompare(b.number, undefined, { numeric: true })
  })

  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, JSON.stringify(allCards, null, 2))

  console.log(`\nCatalog saved: ${allCards.length} total cards`)
  console.log(`  EN: ${allCards.filter(c => c.language === 'en').length}`)
  console.log(`  PT: ${allCards.filter(c => c.language === 'pt').length}`)
  console.log(`  JA: ${allCards.filter(c => c.language === 'ja').length}`)
}

main().catch(console.error)
