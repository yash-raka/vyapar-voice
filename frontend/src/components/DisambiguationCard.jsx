import React from 'react'

export default function DisambiguationCard({ candidates, qty, unit, onSelect, onDismiss }) {
  if (!candidates || candidates.length === 0) return null

  return (
    <div className="disambig-overlay" onClick={onDismiss}>
      <div className="disambig-card" onClick={e => e.stopPropagation()}>
        <div className="disambig-header">
          <span className="disambig-icon">🤔</span>
          <div>
            <h4>Which item did you mean?</h4>
            <p className="disambig-qty">Qty: <strong>{qty} {unit || ''}</strong></p>
          </div>
          <button className="btn-icon" onClick={onDismiss} title="Dismiss">✕</button>
        </div>
        <div className="disambig-options">
          {candidates.map(({ item, score, matchedAlias }) => (
            <button
              key={item.item_id}
              className="disambig-option"
              onClick={() => onSelect(item)}
            >
              <div className="disambig-option-name">{item.canonical_name}</div>
              <div className="disambig-option-meta">
                <span className="disambig-alias">Matched: "{matchedAlias}"</span>
                <span className="disambig-rate">₹{item.unit_rate}/{item.base_unit}</span>
              </div>
              <div className="disambig-confidence">
                <div
                  className="disambig-bar"
                  style={{ width: `${Math.round(score * 100)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
        <button className="btn btn-ghost disambig-dismiss" onClick={onDismiss}>
          None of these — dismiss
        </button>
      </div>
    </div>
  )
}
