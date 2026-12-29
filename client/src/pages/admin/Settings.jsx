import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import AdminLayout from '../../components/layout/AdminLayout';

export default function AdminSettings() {
  const [form, setForm] = useState({
    storeName: '',
    storeTagline: '',
    storePhone: '',
    storeAddress: '',
    minimumOrderValue: 500,
    gstPercentage: 5,
    announcement: '',
    upiId: '',
    accountName: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/settings').then((r) => {
      const s = r.data.settings || {};
      setForm({
        storeName: s.storeName || '',
        storeTagline: s.storeTagline || '',
        storePhone: s.storePhone || '',
        storeAddress: s.storeAddress || '',
        minimumOrderValue: s.minimumOrderValue ?? 500,
        gstPercentage: s.gstPercentage ?? 5,
        announcement: s.announcement || '',
        upiId: s.upiQrCode?.upiId || '',
        accountName: s.upiQrCode?.accountName || '',
      });
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/settings', {
        storeName: form.storeName,
        storeTagline: form.storeTagline,
        storePhone: form.storePhone,
        storeAddress: form.storeAddress,
        minimumOrderValue: Number(form.minimumOrderValue),
        gstPercentage: Number(form.gstPercentage),
        announcement: form.announcement,
        upiQrCode: {
          upiId: form.upiId,
          accountName: form.accountName,
        },
      });
      toast.success('Settings saved!');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AdminLayout title="Store & Thermal Receipt Settings" subtitle="Configure store branding, GST, UPI details, and thermal header">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 max-w-2xl space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Store Name</label>
            <input value={form.storeName} onChange={set('storeName')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Tagline</label>
            <input value={form.storeTagline} onChange={set('storeTagline')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Store Phone</label>
            <input value={form.storePhone} onChange={set('storePhone')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Default GST %</label>
            <input type="number" min="0" max="28" value={form.gstPercentage} onChange={set('gstPercentage')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Store Address</label>
            <input value={form.storeAddress} onChange={set('storeAddress')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">UPI ID</label>
            <input value={form.upiId} onChange={set('upiId')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">UPI Account Name</label>
            <input value={form.accountName} onChange={set('accountName')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Announcement Banner</label>
            <input value={form.announcement} onChange={set('announcement')} className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm" />
          </div>
        </div>

        <button type="submit" disabled={saving} className="px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center gap-2">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </AdminLayout>
  );
}
