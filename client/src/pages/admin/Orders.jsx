import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { formatPrice, formatDateTime } from '../../utils/formatPrice';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../../utils/constants';
import AdminLayout from '../../components/layout/AdminLayout';
import ConfirmModal from '../../components/common/ConfirmModal';

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOrders = () => {
    api
      .get('/orders/admin/all', { params: { status } })
      .then((r) => setOrders(r.data.orders || []))
      .catch(() => {});
  };

  useEffect(loadOrders, [status]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/orders/${deleteTarget._id}`);
      toast.success(`Order ${deleteTarget.orderNumber} deleted`);
      setOrders((prev) => prev.filter((o) => o._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete order');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout title="B2B Orders Management" subtitle="Verify payments and update fulfillment status">
      <div className="space-y-4">
        <div className="flex gap-2 overflow-x-auto">
          {['all', 'awaiting_payment', 'payment_verified', 'packing', 'out_for_delivery', 'delivered'].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize whitespace-nowrap ${
                status === s ? 'bg-gray-900 text-white' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Order #</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Payment</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => {
                const os = ORDER_STATUS_META[o.orderStatus] || { label: o.orderStatus, color: 'bg-gray-100' };
                const ps = PAYMENT_STATUS_META[o.paymentStatus] || { label: o.paymentStatus, color: 'bg-gray-100' };
                return (
                  <tr key={o._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-extrabold text-gray-900">{o.orderNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{o.customer?.businessName || o.customer?.fullName}</p>
                      <p className="text-xs text-gray-400">{o.customer?.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${ps.color}`}>{ps.label}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${os.color}`}>{os.label}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">{formatDateTime(o.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-bold">{formatPrice(o.pricing?.totalAmount)}</td>
                    <td className="px-4 py-3 text-right space-x-3 whitespace-nowrap">
                      <Link to={`/admin/orders/${o._id}`} className="text-orange-600 font-bold text-xs inline-flex items-center gap-1">
                        Manage <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        onClick={() => setDeleteTarget(o)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold"
                        title="Delete Order"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Order"
        message="Please confirm that you want to delete this order"
        itemLabel={deleteTarget ? `${deleteTarget.orderNumber} — ${deleteTarget.customer?.businessName || deleteTarget.customer?.fullName || ''}` : ''}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
