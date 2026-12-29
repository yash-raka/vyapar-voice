import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Package, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useCartStore from '../store/cartStore';
import { CATEGORIES } from '../utils/constants';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get('/products', {
          params: { category, search, limit: 60 },
        });
        setProducts(res.data.products || []);
      } catch (err) {
        toast.error('Failed to load catalog');
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [category, search]);

  const handleAdd = (p) => {
    addItem(p, p.moq || 1);
    toast.success(`Added ${p.moq || 1} ${p.unit} of ${p.name}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Search & Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Direct APMC Wholesale Rates
            </div>
            <h1 className="text-2xl sm:text-3xl font-black">Wholesale Product Catalog</h1>
            <p className="text-orange-50 text-sm mt-1">
              Search in English, Marathi, or Hindi (e.g. “kanda”, “rice”, “तेल”, “dal”)
            </p>
          </div>
          <div className="relative w-full md:w-96">
            <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or aliases..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white text-gray-900 text-sm font-medium outline-none shadow-sm"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition ${
                category === cat
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-orange-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-200 p-4 h-64 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="font-bold text-gray-800">No products found</p>
            <p className="text-sm text-gray-500 mt-1">Try another search term or category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => {
              const savings = p.mrp && p.mrp > p.wholesalePrice
                ? Math.round(((p.mrp - p.wholesalePrice) / p.mrp) * 100)
                : 0;
              return (
                <div
                  key={p._id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col justify-between hover:shadow-md transition"
                >
                  <div>
                    <Link to={`/product/${p.slug}`} className="block">
                      <div className="h-36 rounded-xl bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center mb-3 overflow-hidden relative">
                        {p.image?.url ? (
                          <img src={p.image.url} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-4xl font-black text-orange-400">{p.name.charAt(0)}</span>
                        )}
                        {savings > 0 && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">
                            {savings}% OFF
                          </span>
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg bg-white/90 text-gray-700 text-[10px] font-bold border border-gray-200">
                          MOQ: {p.moq} {p.unit}
                        </span>
                      </div>
                      <p className="text-[11px] font-bold text-orange-600 uppercase">{p.category}</p>
                      <h3 className="font-bold text-gray-900 text-sm mt-0.5 line-clamp-1">{p.name}</h3>
                    </Link>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">{p.description || 'Wholesale bulk pack'}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-black text-base text-gray-900">
                        {formatPrice(p.wholesalePrice)}
                        <span className="text-xs font-medium text-gray-500">/{p.unit}</span>
                      </p>
                      {p.mrp && p.mrp > p.wholesalePrice && (
                        <p className="text-[11px] text-gray-400 line-through">MRP {formatPrice(p.mrp)}</p>
                      )}
                    </div>
                    <button
                      onClick={() => handleAdd(p)}
                      disabled={p.stock <= 0}
                      className="px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center gap-1 transition disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
