import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { QrCode, Upload, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';

export default function Payment() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [settings, setSettings] = useState(null);
  const [upiTxnId, setUpiTxnId] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (orderId) {
      api.get(`/orders/${orderId}`).then((r) => setOrder(r.data.order)).catch(() => {});
    }
    api.get('/admin/settings/public').then((r) => setSettings(r.data.settings)).catch(() => {});
  }, [orderId]);

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.post('/upload?folder=payment-proofs', fd);
      setScreenshotUrl(res.data.url);
      toast.success('Screenshot uploaded!');
    } catch {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!orderId) return;
    setSubmitting(true);
    try {
      await api.post(`/orders/${orderId}/payment-proof`, {
        upiTransactionId: upiTxnId,
        screenshotUrl,
      });
      toast.success('Payment proof submitted!');
      navigate(`/order-confirmed/${orderId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center mx-auto mb-3">
              <QrCode className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-black text-gray-900">Complete UPI Payment</h1>
            {order && (
              <p className="text-sm text-gray-500 mt-1">
                Order <span className="font-bold text-gray-900">{order.orderNumber}</span> • Amount:{' '}
                <span className="font-black text-orange-600">{formatPrice(order.pricing.totalAmount)}</span>
              </p>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-center space-y-1">
            <p className="text-xs font-bold text-orange-700 uppercase">Pay via UPI ID</p>
            <p className="text-lg font-black text-gray-900">{settings?.upiQrCode?.upiId || 'wholesalemart@upi'}</p>
            <p className="text-xs text-gray-600">{settings?.upiQrCode?.accountName || 'WholeSaleMart Enterprise'}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                UPI Transaction / UTR ID *
              </label>
              <input
                required
                value={upiTxnId}
                onChange={(e) => setUpiTxnId(e.target.value)}
                placeholder="e.g. 429183920192"
                className="w-full px-4 py-3 rounded-xl border border-gray-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                Payment Screenshot (Optional)
              </label>
              <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-gray-300 hover:border-orange-400 cursor-pointer text-sm font-semibold text-gray-600">
                <Upload className="w-4 h-4 text-orange-500" />
                {uploading ? 'Uploading...' : screenshotUrl ? 'Screenshot Attached ✓' : 'Upload Payment Screenshot'}
                <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              <CheckCircle2 className="w-5 h-5" />
              {submitting ? 'Submitting...' : 'Submit Payment Proof'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
