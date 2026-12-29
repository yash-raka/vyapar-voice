import React, { useEffect, useState } from 'react';
import { Printer, Search, Receipt, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { formatPrice, formatDateTime } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';
import PrintPreviewModal from '../components/voice/PrintPreviewModal';
import ConfirmModal from '../components/common/ConfirmModal';

export default function VoiceBillsHistory() {
  const [bills, setBills] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [printOpen, setPrintOpen] = useState(false);
  const [previewText, setPreviewText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      api
        .get('/bills', { params: { search } })
        .then((r) => setBills(r.data.bills || []))
        .catch(() => toast.error('Failed to load bills'))
        .finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const handlePrint = async (bill) => {
    try {
      const res = await api.post(`/bills/${bill._id}/print`, { bill_data: bill });
      setPreviewText(res.data.preview_text);
      setPrintOpen(true);
    } catch {
      toast.error('Failed to generate receipt');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/bills/${deleteTarget._id}`);
      toast.success(`Bill ${deleteTarget.billNumber} deleted`);
      setBills((prev) => prev.filter((b) => b._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete bill');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-gray-900">Voice POS Bills History</h1>
            <p className="text-sm text-gray-500">All counter invoices &amp; thermal receipt reprints</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill # or customer..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 bg-white text-sm"
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3.5 text-left">Bill #</th>
                <th className="px-5 py-3.5 text-left">Customer</th>
                <th className="px-5 py-3.5 text-left">Items</th>
                <th className="px-5 py-3.5 text-left">Payment</th>
                <th className="px-5 py-3.5 text-left">Date</th>
                <th className="px-5 py-3.5 text-right">Total</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-gray-400">Loading bills...</td>
                </tr>
              ) : bills.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-gray-400">
                    <Receipt className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                    No POS bills recorded yet.
                  </td>
                </tr>
              ) : (
                bills.map((b) => (
                  <tr key={b._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-extrabold text-gray-900">{b.billNumber}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-gray-800">{b.customerName}</p>
                      {b.customerPhone && <p className="text-xs text-gray-400">{b.customerPhone}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{b.lineItems?.length || 0} items</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-bold uppercase">
                        {b.paymentMethod}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{formatDateTime(b.createdAt)}</td>
                    <td className="px-5 py-3.5 text-right font-black text-gray-900">{formatPrice(b.total)}</td>
                    <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handlePrint(b)}
                        className="px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-orange-600 text-xs font-bold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                      <button
                        onClick={() => setDeleteTarget(b)}
                        className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold inline-flex items-center gap-1"
                        title="Delete Bill"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PrintPreviewModal open={printOpen} previewText={previewText} onClose={() => setPrintOpen(false)} />
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete POS Bill"
        message="Please confirm that you want to delete this order"
        itemLabel={deleteTarget ? `${deleteTarget.billNumber} — ${deleteTarget.customerName}` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
