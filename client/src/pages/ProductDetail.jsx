import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, ShoppingBag, CheckCircle2, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useCartStore from '../store/cartStore';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';

export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const addItem = useCartStore((s) => s.addItem);

  useEffect(() => {
    api
      .get(`/products/slug/${slug}`)
      .then((res) => {
        setProduct(res.data.product);
        setQty(res.data.product.moq || 1);
      })
      .catch(() => toast.error('Product not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto p-8">
          <div className="bg-white rounded-3xl h-96 animate-pulse border border-gray-200" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto p-8 text-center">
          <p className="font-bold text-gray-800">Product not found</p>
          <Link to="/shop" className="text-orange-600 font-bold text-sm mt-2 inline-block">
            ← Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const convEntries = Object.entries(product.unitConversions || {});

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-orange-600">
          <ArrowLeft className="w-4 h-4" />
          Back to Catalog
        </Link>

        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 grid md:grid-cols-2 gap-8 shadow-xs">
          <div className="h-72 sm:h-80 rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center overflow-hidden">
            {product.image?.url ? (
              <img src={product.image.url} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-7xl font-black text-orange-400">{product.name.charAt(0)}</span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-600 text-xs font-bold">
                {product.category}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-2">{product.name}</h1>
              {product.brand && <p className="text-sm text-gray-500 mt-0.5">Brand: {product.brand}</p>}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-gray-900">
                {formatPrice(product.wholesalePrice)}
              </span>
              <span className="text-sm font-semibold text-gray-500">per {product.unit}</span>
              {product.mrp && product.mrp > product.wholesalePrice && (
                <span className="text-sm text-gray-400 line-through">MRP {formatPrice(product.mrp)}</span>
              )}
            </div>

            <p className="text-sm text-gray-600 leading-relaxed">{product.description}</p>

            <div className="flex flex-wrap gap-3 text-xs font-semibold">
              <span className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700">
                MOQ: {product.moq} {product.unit}
              </span>
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                In Stock ({product.stock} {product.unit})
              </span>
            </div>

            {convEntries.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200">
                <p className="text-xs font-bold text-gray-700 uppercase mb-1.5">Bulk Pack Conversions</p>
                <div className="flex flex-wrap gap-2">
                  {convEntries.map(([u, mult]) => (
                    <span key={u} className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-xs font-semibold">
                      1 {u} = {mult} {product.unit}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {product.aliases?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase mb-1.5 flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" /> Voice &amp; Search Aliases
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {product.aliases.map((a) => (
                    <span key={a} className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 text-xs">
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-3 flex items-center gap-3">
              <input
                type="number"
                min={product.moq || 1}
                value={qty}
                onChange={(e) => setQty(Math.max(product.moq || 1, Number(e.target.value)))}
                className="w-24 px-3.5 py-3 rounded-xl border border-gray-300 font-bold text-center"
              />
              <button
                onClick={() => {
                  addItem(product, qty);
                  toast.success(`Added ${qty} ${product.unit} to cart`);
                }}
                className="flex-1 py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition"
              >
                <ShoppingBag className="w-5 h-5" />
                Add to Wholesale Cart ({formatPrice(product.wholesalePrice * qty)})
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
