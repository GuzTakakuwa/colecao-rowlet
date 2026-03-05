import { useState, useMemo } from 'react'
import { PinLock } from './components/PinLock'
import { TabBar } from './components/TabBar'
import { ProgressBar } from './components/ProgressBar'
import { CardGrid } from './components/CardGrid'
import { CardModal } from './components/CardModal'
import { ImportExport } from './components/ImportExport'
import { useCollection } from './hooks/useCollection'
import catalog from './data/rowlet-catalog.json'
import './components/App.css'

function App() {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('rowlet-unlocked') === 'true'
  )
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

  if (!unlocked) {
    return <PinLock onUnlock={() => setUnlocked(true)} />
  }

  return (
    <div className="app">
      <header className="app-header">
        <img src="/rowlet-favicon.svg" alt="Rowlet" className="header-icon" />
        <h1>Coleção Rowlet</h1>
        <p className="app-subtitle">Álbum Pokémon TCG</p>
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
