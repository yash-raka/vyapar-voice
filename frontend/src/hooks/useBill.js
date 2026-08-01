import { useState, useCallback } from 'react'

function computeTotal(lines) {
  return lines.reduce((sum, l) => sum + (Number(l.line_total) || 0), 0)
}

export default function useBill() {
  const [lines, setLines]   = useState([])
  const [billId, setBillId] = useState(null)

  const total = computeTotal(lines)

  // Add a new line
  const addLine = useCallback((item, qtyInBase, unitAtEntry, rateAtSale) => {
    const line_total = qtyInBase * rateAtSale
    setLines(prev => [...prev, {
      item_id:          item.item_id,
      canonical_name:   item.canonical_name,
      base_unit:        item.base_unit,
      qty_in_base_units: qtyInBase,
      unit_at_entry:    unitAtEntry,
      rate_at_sale:     rateAtSale,
      line_total,
      _id: Date.now() + Math.random()   // local key for React
    }])
  }, [])

  // Update a line by local index
  const updateLine = useCallback((idx, changes) => {
    setLines(prev => prev.map((l, i) => {
      if (i !== idx) return l
      const updated = { ...l, ...changes }
      // Recompute line_total if qty or rate changed
      updated.line_total = updated.qty_in_base_units * updated.rate_at_sale
      return updated
    }))
  }, [])

  // Remove by index
  const removeLine = useCallback((idx) => {
    setLines(prev => prev.filter((_, i) => i !== idx))
  }, [])

  // Remove last line
  const removeLastLine = useCallback(() => {
    setLines(prev => prev.slice(0, -1))
  }, [])

  // Remove the most recent line that matches item_id
  const removeLineByItemId = useCallback((itemId) => {
    setLines(prev => {
      // Find last index with this item_id
      const lastIdx = [...prev].map((l,i) => ({ l, i }))
                              .filter(x => x.l.item_id === itemId)
                              .pop()?.i
      if (lastIdx === undefined) return prev
      return prev.filter((_, i) => i !== lastIdx)
    })
  }, [])

  const clearBill = useCallback(() => {
    setLines([])
    setBillId(null)
  }, [])

  return {
    lines,
    total,
    billId,
    setBillId,
    addLine,
    updateLine,
    removeLine,
    removeLastLine,
    removeLineByItemId,
    clearBill,
  }
}
