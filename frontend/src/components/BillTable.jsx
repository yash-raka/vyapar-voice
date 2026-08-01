import React, { useState, useRef, useEffect } from 'react'
import ItemSearch from './ItemSearch'

export default function BillTable({ lines, onUpdate, onRemove, items }) {
  return (
    <div className="bill-table-wrap">
      {lines.length === 0 ? (
        <div className="bill-empty">
          <span className="bill-empty-icon">🛒</span>
          <p>No items yet</p>
          <p className="bill-empty-hint">Add items using voice or the search box →</p>
        </div>
      ) : (
        <table className="bill-table">
          <thead>
            <tr>
              <th className="col-name">Item</th>
              <th className="col-qty">Qty</th>
              <th className="col-unit">Unit</th>
              <th className="col-rate">Rate</th>
              <th className="col-total">Total</th>
              <th className="col-del"></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) => (
              <BillRow
                key={line._id}
                line={line}
                idx={idx}
                onUpdate={onUpdate}
                onRemove={onRemove}
                items={items}
              />
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

function BillRow({ line, idx, onUpdate, onRemove, items }) {
  const [editQty,  setEditQty]  = useState(false)
  const [editItem, setEditItem] = useState(false)
  const [editRate, setEditRate] = useState(false)
  const [qtyVal,   setQtyVal]   = useState(line.qty_in_base_units)
  const [rateVal,  setRateVal]  = useState(line.rate_at_sale)
  const qtyRef = useRef(null)
  const rateRef = useRef(null)

  // Keep local qty & rate in sync if line changes from outside
  useEffect(() => { setQtyVal(line.qty_in_base_units) }, [line.qty_in_base_units])
  useEffect(() => { setRateVal(line.rate_at_sale) }, [line.rate_at_sale])

  const commitQty = () => {
    const n = parseFloat(qtyVal)
    if (!isNaN(n) && n > 0) onUpdate(idx, { qty_in_base_units: n })
    setEditQty(false)
  }

  const commitRate = () => {
    const n = parseFloat(rateVal)
    if (!isNaN(n) && n >= 0) onUpdate(idx, { rate_at_sale: n })
    setEditRate(false)
  }

  const handleQtyKey = (e) => {
    if (e.key === 'Enter') commitQty()
    if (e.key === 'Escape') { setQtyVal(line.qty_in_base_units); setEditQty(false) }
  }

  const handleRateKey = (e) => {
    if (e.key === 'Enter') commitRate()
    if (e.key === 'Escape') { setRateVal(line.rate_at_sale); setEditRate(false) }
  }

  useEffect(() => { if (editQty && qtyRef.current) qtyRef.current.focus() }, [editQty])
  useEffect(() => { if (editRate && rateRef.current) rateRef.current.focus() }, [editRate])

  return (
    <tr className="bill-row">
      {/* Item name cell */}
      <td className="col-name">
        {editItem ? (
          <ItemSearch
            items={items}
            autoFocus
            onSelect={(item) => {
              onUpdate(idx, {
                item_id: item.item_id,
                canonical_name: item.canonical_name,
                base_unit: item.base_unit,
                unit_at_entry: item.base_unit,
                rate_at_sale: item.unit_rate,
              })
              setEditItem(false)
            }}
            onBlur={() => setEditItem(false)}
            placeholder="Search item..."
          />
        ) : (
          <span
            className="cell-item-name"
            onClick={() => setEditItem(true)}
            title="Click to change item"
          >
            {line.canonical_name}
            <span className="edit-hint">✏️</span>
          </span>
        )}
      </td>

      {/* Qty cell — bold, editable */}
      <td className="col-qty">
        {editQty ? (
          <input
            ref={qtyRef}
            className="inline-input qty-input"
            type="number"
            min="0"
            step="0.5"
            value={qtyVal}
            onChange={e => setQtyVal(e.target.value)}
            onBlur={commitQty}
            onKeyDown={handleQtyKey}
          />
        ) : (
          <span
            className="cell-qty"
            onClick={() => setEditQty(true)}
            title="Click to edit qty"
          >
            {Number(line.qty_in_base_units)}
          </span>
        )}
      </td>

      <td className="col-unit">
        <span className="cell-unit">{line.unit_at_entry || line.base_unit}</span>
      </td>

      {/* Rate — colored, editable */}
      <td className="col-rate">
        {editRate ? (
          <input
            ref={rateRef}
            className="inline-input qty-input"
            type="number"
            min="0"
            step="0.5"
            value={rateVal}
            onChange={e => setRateVal(e.target.value)}
            onBlur={commitRate}
            onKeyDown={handleRateKey}
          />
        ) : (
          <span
            className="cell-rate cell-editable"
            onClick={() => setEditRate(true)}
            title="Click to edit rate"
            style={{ cursor: 'pointer', padding: '0.2rem 0.5rem', borderRadius: '4px', transition: '0.2s' }}
            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            ₹{Number(line.rate_at_sale)}
            <span className="edit-hint" style={{marginLeft: '0.5rem'}}>✏️</span>
          </span>
        )}
      </td>

      {/* Total — highlighted */}
      <td className="col-total">
        <span className="cell-total">₹{Number(line.line_total).toFixed(2)}</span>
      </td>

      <td className="col-del">
        <button
          className="btn-icon delete-line"
          onClick={() => onRemove(idx)}
          title="Remove line"
        >✕</button>
      </td>
    </tr>
  )
}
