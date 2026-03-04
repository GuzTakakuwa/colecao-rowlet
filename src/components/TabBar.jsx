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
