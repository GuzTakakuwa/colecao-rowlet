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
            {owned ? '✓ Tenho esta carta' : '+ Adicionar à coleção'}
          </button>
        </div>
      </div>
    </div>
  )
}
