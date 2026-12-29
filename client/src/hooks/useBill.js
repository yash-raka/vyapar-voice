import { useState, useCallback } from 'react';
import { convertToBase } from '../utils/voiceParser';

export default function useBill() {
  const [lines, setLines] = useState([]);

  const addItem = useCallback((item, qty = 1, unit = null) => {
    const entryUnit = unit || item.base_unit;
    const baseQty = convertToBase(Number(qty) || 1, entryUnit, item);
    const rate = Number(item.unit_rate);

    setLines((prev) => {
      const idx = prev.findIndex((l) => l.item_id === item.item_id);
      if (idx !== -1) {
        return prev.map((l, i) => {
          if (i !== idx) return l;
          const newQty = Number((l.qty_in_base_units + baseQty).toFixed(3));
          return {
            ...l,
            qty_in_base_units: newQty,
            line_total: Number((newQty * l.rate_at_sale).toFixed(2)),
          };
        });
      }
      return [
        ...prev,
        {
          item_id: item.item_id,
          canonical_name: item.canonical_name,
          base_unit: item.base_unit,
          qty_in_base_units: Number(baseQty.toFixed(3)),
          unit_at_entry: item.base_unit,
          rate_at_sale: rate,
          line_total: Number((baseQty * rate).toFixed(2)),
        },
      ];
    });
  }, []);

  const updateLineQty = useCallback((itemId, newQty) => {
    const q = Math.max(0.01, Number(newQty) || 0.01);
    setLines((prev) =>
      prev.map((l) =>
        l.item_id === itemId
          ? {
              ...l,
              qty_in_base_units: Number(q.toFixed(3)),
              line_total: Number((q * l.rate_at_sale).toFixed(2)),
            }
          : l
      )
    );
  }, []);

  const removeLine = useCallback((itemId) => {
    setLines((prev) => prev.filter((l) => l.item_id !== itemId));
  }, []);

  const removeLast = useCallback(() => {
    setLines((prev) => prev.slice(0, -1));
  }, []);

  const removeByName = useCallback((query) => {
    const q = query.toLowerCase().trim();
    setLines((prev) =>
      prev.filter((l) => !l.canonical_name.toLowerCase().includes(q))
    );
  }, []);

  const clearBill = useCallback(() => setLines([]), []);

  const subtotal = Number(lines.reduce((s, l) => s + l.line_total, 0).toFixed(2));

  return {
    lines,
    addItem,
    updateLineQty,
    removeLine,
    removeLast,
    removeByName,
    clearBill,
    subtotal,
  };
}
