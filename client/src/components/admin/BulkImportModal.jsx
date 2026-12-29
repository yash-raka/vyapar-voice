import React, { useState } from 'react';
import { Upload, X, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    return {
      name: obj.name || obj.canonical_name,
      wholesalePrice: Number(obj.wholesaleprice || obj.unit_rate || obj.price),
      unit: obj.unit || obj.base_unit || 'kg',
      category: obj.category || 'Other',
      aliases: obj.aliases ? obj.aliases.split(/[|;]/).map((s) => s.trim()).filter(Boolean) : [],
      stock: obj.stock !== undefined && obj.stock !== '' ? Number(obj.stock) : 500,
    };
  });
}

export default function BulkImportModal({ open, onClose, onSuccess }) {
  const [parsed, setParsed] = useState([]);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        let items = [];
        if (file.name.endsWith('.json')) {
          const json = JSON.parse(text);
          items = Array.isArray(json) ? json : json.items || [];
        } else {
          items = parseCSV(text);
        }
        setParsed(items);
        toast.success(`Parsed ${items.length} products ready to import`);
      } catch (err) {
        toast.error('Failed to parse file. Use valid CSV or JSON.');
      }
    };
    reader.readAsText(file);
  };

  const handleUpload = async () => {
    if (parsed.length === 0) return;
    setLoading(true);
    try {
      const res = await api.post('/products/bulk', { items: parsed });
      toast.success(res.data.message);
      setParsed([]);
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk import failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-orange-500" />
            <h3 className="font-bold text-gray-900">Bulk Import Inventory (CSV / JSON)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files[0]);
            }}
            className="block border-2 border-dashed border-gray-300 hover:border-orange-400 rounded-2xl p-8 text-center cursor-pointer bg-gray-50 transition"
          >
            <Upload className="w-8 h-8 text-orange-500 mx-auto mb-2" />
            <p className="font-bold text-sm text-gray-800">Drop CSV or JSON file here, or click to browse</p>
            <p className="text-xs text-gray-500 mt-1">
              CSV columns: <code>name,wholesalePrice,unit,category,aliases,stock</code> (aliases separated by <code>|</code>)
            </p>
            <input
              type="file"
              accept=".csv,.json"
              className="hidden"
              onChange={(e) => handleFile(e.target.files[0])}
            />
          </label>

          {parsed.length > 0 && (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Preview ({parsed.length} items)
              </div>
              <div className="max-h-52 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 text-gray-500 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Name</th>
                      <th className="px-3 py-2 text-left">Price</th>
                      <th className="px-3 py-2 text-left">Unit</th>
                      <th className="px-3 py-2 text-left">Aliases</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {parsed.slice(0, 15).map((item, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 font-semibold">{item.name || item.canonical_name}</td>
                        <td className="px-3 py-2">₹{item.wholesalePrice ?? item.unit_rate}</td>
                        <td className="px-3 py-2">{item.unit || item.base_unit}</td>
                        <td className="px-3 py-2 text-gray-500 truncate max-w-[180px]">
                          {Array.isArray(item.aliases) ? item.aliases.join(', ') : item.aliases}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-2.5">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold">
            Cancel
          </button>
          <button
            onClick={handleUpload}
            disabled={parsed.length === 0 || loading}
            className="px-5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold disabled:opacity-50"
          >
            {loading ? 'Importing...' : `Import ${parsed.length} Products`}
          </button>
        </div>
      </div>
    </div>
  );
}
