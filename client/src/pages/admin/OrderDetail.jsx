import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/client';
import { formatPrice, formatDateTime } from '../../utils/formatPrice';
import { ORDER_STATUS_META } from '../../utils/constants';
import AdminLayout from '../../components/layout/AdminLayout';
import ConfirmModal from '../../components/common/ConfirmModal';

export default function AdminOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch(() => {});
  };

  useEffect(load, [id]);

  const handleDeleteOrder = async () => {
    setDeleting(true);
    try {
      await api.delete(`/orders/${id}`);
      toast.success(`Order ${order?.orderNumber} deleted`);
      navigate('/admin/orders');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete order');
    } finally {
      setDeleting(false);
    }
  };

  const handleVerify = async (action) => {
    try {
      await api.put(`/orders/${id}/verify-payment`, { action });
      toast.success(`Payment ${action}d`);
      load();
    } catch {
      toast.error('Failed to verify payment');
    }
  };

  const handleStatus = async (orderStatus) => {
    try {
      await api.put(`/orders/${id}/status`, { orderStatus });
      toast.success('Order status updated');
      load();
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (!order) {
    return (
      <AdminLayout title="Order Detail">
        <div className="h-64 bg-white rounded-2xl animate-pulse" />
      </AdminLayout>
    );
  }

  return (
    <AdminLayout
      title={`Order ${order.orderNumber}`}
      subtitle={`Placed on ${formatDateTime(order.createdAt)}`}
      actions={
        <>
          <button
            onClick={() => setConfirmOpen(true)}
            className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-sm font-bold flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" /> Delete Order
          </button>
          <Link to="/admin/orders" className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-bold flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> All Orders
          </Link>
        </>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
          <h2 className="font-extrabold text-gray-900">Order Items</h2>
          <div className="divide-y divide-gray-100">
            {order.items?.map((i, idx) => (
              <div key={idx} className="py-3 flex justify-between text-sm">
                <div>
                  <p className="font-bold text-gray-900">{i.productName}</p>
                  <p className="text-xs text-gray-500">{i.quantity} {i.unit} × {formatPrice(i.wholesalePrice)}</p>
                </div>
                <span className="font-bold">{formatPrice(i.lineTotal)}</span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 pt-3 text-right space-y-1">
            <p className="text-sm text-gray-600">Subtotal: {formatPrice(order.pricing?.subtotal)}</p>
            <p className="text-sm text-gray-600">GST: {formatPrice(order.pricing?.gstAmount)}</p>
            <p className="text-xl font-black text-orange-600">Total: {formatPrice(order.pricing?.totalAmount)}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h3 className="font-extrabold text-gray-900 text-sm">Payment Verification</h3>
            <p className="text-xs text-gray-600">
              Status: <span className="font-bold uppercase">{order.paymentStatus}</span>
            </p>
            {order.paymentProof?.upiTransactionId && (
              <p className="text-xs bg-gray-50 p-2 rounded-lg">
                UTR / Txn ID: <span className="font-bold">{order.paymentProof.upiTransactionId}</span>
              </p>
            )}
            {order.paymentProof?.screenshotUrl && (
              <img src={order.paymentProof.screenshotUrl} alt="Payment Proof" className="rounded-xl border border-gray-200 max-h-48 object-contain w-full" />
            )}
            <div className="flex gap-2">
              <button onClick={() => handleVerify('approve')} className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Approve
              </button>
              <button onClick={() => handleVerify('reject')} className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center justify-center gap-1">
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <h3 className="font-extrabold text-gray-900 text-sm">Update Fulfillment Status</h3>
            <select
              value={order.orderStatus}
              onChange={(e) => handleStatus(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold"
            >
              {Object.entries(ORDER_STATUS_META).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete Order"
        message="Please confirm that you want to delete this order"
        itemLabel={order?.orderNumber}
        loading={deleting}
        onConfirm={handleDeleteOrder}
        onCancel={() => setConfirmOpen(false)}
      />
    </AdminLayout>
  );
}
