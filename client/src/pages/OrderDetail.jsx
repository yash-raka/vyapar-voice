import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, XCircle } from 'lucide-react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import api from '../api/client';
import { formatPrice, formatDateTime } from '../utils/formatPrice';
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from '../utils/constants';
import Navbar from '../components/layout/Navbar';
import ConfirmModal from '../components/common/ConfirmModal';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      const res = await api.put(`/orders/${id}/cancel`);
      setOrder(res.data.order);
      setCancelOpen(false);
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data.order)).catch(() => {});

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      withCredentials: true,
    });
    socket.on('connect', () => socket.emit('join_order_room', id));
    socket.on('order_status_updated', (payload) => {
      if (payload.orderId === id) {
        setOrder((prev) =>
          prev
            ? { ...prev, orderStatus: payload.orderStatus, paymentStatus: payload.paymentStatus }
            : prev
        );
        toast.success(`Order updated: ${payload.orderStatus.replace(/_/g, ' ')}`);
      }
    });
    return () => socket.disconnect();
  }, [id]);

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-4xl mx-auto p-8">
          <div className="h-64 bg-white rounded-3xl animate-pulse border border-gray-200" />
        </div>
      </div>
    );
  }

  const os = ORDER_STATUS_META[order.orderStatus] || { label: order.orderStatus, color: 'bg-gray-100' };
  const ps = PAYMENT_STATUS_META[order.paymentStatus] || { label: order.paymentStatus, color: 'bg-gray-100' };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-orange-600">
          <ArrowLeft className="w-4 h-4" />
          Back to My Orders
        </Link>

        <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h1 className="text-2xl font-black text-gray-900">{order.orderNumber}</h1>
              <p className="text-xs text-gray-500 mt-0.5">Placed on {formatDateTime(order.createdAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${ps.color}`}>Payment: {ps.label}</span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${os.color}`}>{os.label}</span>
              {!['delivered', 'cancelled'].includes(order.orderStatus) && (
                <button
                  onClick={() => setCancelOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold inline-flex items-center gap-1"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Order
                </button>
              )}
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {order.items?.map((item, idx) => (
              <div key={idx} className="py-3 flex justify-between items-center text-sm">
                <div>
                  <p className="font-bold text-gray-900">{item.productName}</p>
                  <p className="text-xs text-gray-500">
                    {item.quantity} {item.unit} × {formatPrice(item.wholesalePrice)}
                  </p>
                </div>
                <span className="font-bold text-gray-900">{formatPrice(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-200 pt-4 flex flex-col sm:flex-row justify-between gap-4">
            <div className="text-xs text-gray-600 space-y-0.5">
              <p className="font-bold text-gray-900 uppercase">Delivery Address</p>
              <p>{order.deliveryAddress?.businessName} ({order.deliveryAddress?.contactPerson})</p>
              <p>{order.deliveryAddress?.street}, {order.deliveryAddress?.area}</p>
              <p>{order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}</p>
            </div>
            <div className="text-right space-y-1 text-sm">
              <p className="text-gray-600">Subtotal: {formatPrice(order.pricing?.subtotal)}</p>
              <p className="text-gray-600">GST: {formatPrice(order.pricing?.gstAmount)}</p>
              <p className="text-xl font-black text-orange-600">Total: {formatPrice(order.pricing?.totalAmount)}</p>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel Order"
        message="Please confirm that you want to cancel this order"
        itemLabel={order.orderNumber}
        confirmText="Confirm Cancel"
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
