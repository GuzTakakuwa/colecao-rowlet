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
