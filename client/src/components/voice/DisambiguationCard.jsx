import React from 'react';
import { HelpCircle, X } from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';

export default function DisambiguationCard({ data, onSelect, onDismiss }) {
  if (!data) return null;

  return (
    <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold text-sm text-gray-900">
              Did you mean one of these for “{data.itemQuery}”?
            </p>
            <p className="text-xs text-gray-600">
              Qty: {data.qty} {data.unit || ''} • Select the matching product
            </p>
          </div>
        </div>
        <button onClick={onDismiss} className="p-1 rounded-lg hover:bg-amber-100 text-gray-500">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {data.candidates.map(({ item, score, matchedAlias }) => {
          const pct = Math.round(score * 100);
          return (
            <button
              key={item.item_id}
              onClick={() => onSelect(item, data.qty, data.unit)}
              className="text-left p-3 rounded-xl bg-white border border-amber-200 hover:border-orange-500 hover:shadow-sm transition"
            >
              <p className="font-bold text-sm text-gray-900 truncate">{item.canonical_name}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {formatPrice(item.unit_rate)} / {item.base_unit} • via “{matchedAlias}”
              </p>
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[11px] font-bold text-orange-600">{pct}%</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
