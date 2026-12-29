import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Upload, Search, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { formatPrice } from '../../utils/formatPrice';
import AdminLayout from '../../components/layout/AdminLayout';
import BulkImportModal from '../../components/admin/BulkImportModal';

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);

  const loadProducts = () => {
    api
      .get('/products', { params: { search, includeInactive: 'true', limit: 100 } })
      .then((r) => setProducts(r.data.products || []))
      .catch(() => toast.error('Failed to load products'));
  };

  useEffect(() => {
    const t = setTimeout(loadProducts, 200);
    return () => clearTimeout(t);
  }, [search]);

  const handleToggleActive = async (p) => {
    try {
      await api.put(`/products/${p._id}`, { isActive: !p.isActive });
      toast.success(`${p.name} ${!p.isActive ? 'activated' : 'deactivated'}`);
      loadProducts();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}" permanently?`)) return;
    try {
      await api.delete(`/products/${p._id}`);
      toast.success('Product deleted');
      loadProducts();
    } catch {
      toast.error('Failed to delete');
    }
  };

  return (
    <AdminLayout
      title="Inventory & Voice Aliases"
      subtitle="Manage wholesale catalog, stock, unit conversions, and multilingual voice aliases"
      actions={
        <>
          <button
            onClick={() => setBulkOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-sm font-bold flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4 text-orange-500" />
            Bulk CSV/JSON
          </button>
          <Link
            to="/admin/products/new"
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </Link>
        </>
      }
    >
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or voice aliases..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm"
          />
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Product</th>
                <th className="px-4 py-3 text-left">Category</th>
                <th className="px-4 py-3 text-right">Rate</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-left">Voice Aliases</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((p) => (
                <tr key={p._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-bold text-gray-900">{p.name}</td>
                  <td className="px-4 py-3 text-xs text-gray-600">{p.category}</td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {formatPrice(p.wholesalePrice)}/{p.unit}
                  </td>
                  <td className="px-4 py-3 text-right">{p.stock}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 max-w-xs truncate">
                    {(p.aliases || []).join(', ') || '—'}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggleActive(p)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        p.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <Link
                      to={`/admin/products/${p._id}/edit`}
                      className="inline-flex p-1.5 rounded-lg text-gray-500 hover:text-orange-600 hover:bg-orange-50"
                    >
                      <Edit2 className="w-4 h-4" />
                    </Link>
                    <button
                      onClick={() => handleDelete(p)}
                      className="inline-flex p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <BulkImportModal open={bulkOpen} onClose={() => setBulkOpen(false)} onSuccess={loadProducts} />
    </AdminLayout>
  );
}
