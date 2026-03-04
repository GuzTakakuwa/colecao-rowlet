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
