import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { PRODUCT_CATEGORIES, UNITS } from '../../utils/constants';
import AdminLayout from '../../components/layout/AdminLayout';

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    category: 'Grains & Pulses',
    brand: '',
    description: '',
    wholesalePrice: '',
    mrp: '',
    unit: 'kg',
    moq: 1,
    stock: 500,
    aliasesText: '',
    conversionsText: '',
    isActive: true,
    isFeatured: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/products/${id}`).then((r) => {
      const p = r.data.product;
      const convStr = Object.entries(p.unitConversions || {})
        .map(([k, v]) => `${k}:${v}`)
        .join(', ');
      setForm({
        name: p.name || '',
        category: p.category || 'Other',
        brand: p.brand || '',
        description: p.description || '',
        wholesalePrice: p.wholesalePrice || '',
        mrp: p.mrp || '',
        unit: p.unit || 'kg',
        moq: p.moq || 1,
        stock: p.stock ?? 500,
        aliasesText: (p.aliases || []).join(', '),
        conversionsText: convStr,
        isActive: p.isActive !== false,
        isFeatured: Boolean(p.isFeatured),
      });
    });
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const unitConversions = {};
      form.conversionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((pair) => {
          const [k, v] = pair.split(':').map((x) => x.trim());
          if (k && !isNaN(Number(v))) unitConversions[k.toLowerCase()] = Number(v);
        });

      const payload = {
        name: form.name,
        category: form.category,
        brand: form.brand,
        description: form.description,
        wholesalePrice: Number(form.wholesalePrice),
        mrp: form.mrp ? Number(form.mrp) : undefined,
        unit: form.unit,
        moq: Number(form.moq) || 1,
        stock: Number(form.stock) || 0,
        aliases: form.aliasesText.split(',').map((a) => a.trim().toLowerCase()).filter(Boolean),
        unitConversions,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
      };

      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        toast.success('Product updated!');
      } else {
        await api.post('/products', payload);
        toast.success('Product created!');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AdminLayout
      title={isEdit ? 'Edit Product & Voice Aliases' : 'Add New Product'}
      actions={
        <Link to="/admin/products" className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-bold flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 max-w-3xl space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Product / Canonical Name *</label>
            <input required value={form.name} onChange={set('name')} placeholder="e.g. तांदूळ (Basmati Rice)" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Category *</label>
            <select value={form.category} onChange={set('category')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
              {PRODUCT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Brand</label>
            <input value={form.brand} onChange={set('brand')} placeholder="e.g. Royal Harvest" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Wholesale Rate (₹) *</label>
            <input type="number" step="0.01" required value={form.wholesalePrice} onChange={set('wholesalePrice')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">MRP (₹)</label>
            <input type="number" step="0.01" value={form.mrp} onChange={set('mrp')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Base Unit *</label>
            <select value={form.unit} onChange={set('unit')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm bg-white">
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">MOQ</label>
              <input type="number" min="1" value={form.moq} onChange={set('moq')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Stock</label>
              <input type="number" min="0" value={form.stock} onChange={set('stock')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
              Voice Recognition Aliases (Comma-separated Marathi/Hindi/English)
            </label>
            <input value={form.aliasesText} onChange={set('aliasesText')} placeholder="tandul, chawal, rice, तांदूळ, चावल" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
              Unit Conversions (e.g. <code>bag: 50, tin: 15</code>)
            </label>
            <input value={form.conversionsText} onChange={set('conversionsText')} placeholder="bag: 50" className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Description</label>
            <textarea rows={3} value={form.description} onChange={set('description')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
              Active
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))} />
              Featured
            </label>
          </div>
        </div>

        <button type="submit" disabled={saving} className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Product'}
        </button>
      </form>
    </AdminLayout>
  );
}
