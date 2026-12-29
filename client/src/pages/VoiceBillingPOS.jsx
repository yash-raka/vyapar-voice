import React, { useState, useEffect, useCallback } from 'react';
import {
  Mic,
  MicOff,
  Search,
  Trash2,
  Printer,
  Save,
  Send,
  Sparkles,
  Plus,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import useVoice from '../hooks/useVoice';
import useBill from '../hooks/useBill';
import { parseTranscript } from '../utils/voiceParser';
import { formatPrice } from '../utils/formatPrice';
import Navbar from '../components/layout/Navbar';
import DisambiguationCard from '../components/voice/DisambiguationCard';
import PrintPreviewModal from '../components/voice/PrintPreviewModal';

const SAMPLE_PHRASES = [
  'बटाटा 5 किलो',
  'कांदा 10 kg',
  'tandul 2 bag',
  'sunflower oil 1 tin',
  'cancel last',
];

export default function VoiceBillingPOS() {
  const [items, setItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualText, setManualText] = useState('');
  const [disambiguation, setDisambiguation] = useState(null);
  const [lastFeedback, setLastFeedback] = useState('');

  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [gstPct, setGstPct] = useState(0);
  const [discount, setDiscount] = useState(0);

  const [saving, setSaving] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [previewText, setPreviewText] = useState('');

  const {
    lines,
    addItem,
    updateLineQty,
    removeLine,
    removeLast,
    removeByName,
    clearBill,
    subtotal,
  } = useBill();

  useEffect(() => {
    api
      .get('/products/voice-catalog')
      .then((res) => setItems(res.data.items || []))
      .catch(() => toast.error('Failed to load voice inventory'));
  }, []);

  const logTranscript = useCallback(async (payload) => {
    try {
      await api.post('/logs', payload);
    } catch (_) {}
  }, []);

  const processSpeech = useCallback(
    (rawText, langCode = 'mr-IN') => {
      if (!rawText.trim()) return;
      const result = parseTranscript(rawText, items);

      if (result.type === 'remove_last') {
        removeLast();
        setLastFeedback(`Removed last item ("${rawText}")`);
        toast.success('Removed last item');
        logTranscript({ rawText, language: langCode, commandType: 'remove_last', matched: true, confidence: 1 });
        return;
      }

      if (result.type === 'clear_bill') {
        clearBill();
        setDisambiguation(null);
        setLastFeedback(`Cleared bill ("${rawText}")`);
        toast.success('Bill cleared');
        logTranscript({ rawText, language: langCode, commandType: 'clear_bill', matched: true, confidence: 1 });
        return;
      }

      if (result.type === 'remove_item') {
        removeByName(result.targetName);
        setLastFeedback(`Removed "${result.targetName}"`);
        toast.success(`Removed ${result.targetName}`);
        logTranscript({ rawText, language: langCode, commandType: 'remove_item', matched: true, confidence: 1 });
        return;
      }

      if (result.type === 'add') {
        const { item, score, matchedAlias } = result.bestMatch;
        addItem(item, result.qty, result.unit);
        setDisambiguation(null);
        setLastFeedback(`Added ${result.qty} ${result.unit || item.base_unit} of ${item.canonical_name} (${Math.round(score * 100)}%)`);
        toast.success(`+ ${item.canonical_name} (${result.qty} ${result.unit || item.base_unit})`);
        logTranscript({
          rawText,
          language: langCode,
          commandType: 'add',
          matched: true,
          confidence: score,
          productId: item.item_id,
          matchedAlias,
        });
        return;
      }

      if (result.type === 'ambiguous') {
        setDisambiguation(result);
        setLastFeedback(`Multiple matches for "${result.itemQuery}" — please select`);
        logTranscript({
          rawText,
          language: langCode,
          commandType: 'ambiguous',
          matched: false,
          confidence: result.bestMatch?.score || 0,
        });
        return;
      }

      setLastFeedback(`Could not match "${rawText}" — try manual search`);
      toast.error(`Unmatched: "${rawText}"`);
      logTranscript({ rawText, language: langCode, commandType: result.type, matched: false, confidence: 0 });
    },
    [items, addItem, removeLast, removeByName, clearBill, logTranscript]
  );

  const voice = useVoice({
    lang: 'mr-IN',
    onResult: (text) => processSpeech(text, voice.currentLang),
  });

  const gstAmount = Number(((subtotal * gstPct) / 100).toFixed(2));
  const grandTotal = Math.max(0, Number((subtotal + gstAmount - Number(discount || 0)).toFixed(2)));

  const handleSaveAndPrint = async (shouldPrint = true) => {
    if (lines.length === 0) return toast.error('Add at least one item to the bill');
    setSaving(true);
    try {
      const res = await api.post('/bills', {
        customerName,
        customerPhone,
        paymentMethod,
        gstPercentage: Number(gstPct) || 0,
        discountAmount: Number(discount) || 0,
        lineItems: lines,
        status: 'confirmed',
      });
      const savedBill = res.data.bill;
      toast.success(`Saved ${savedBill.billNumber}!`);

      if (shouldPrint) {
        const printRes = await api.post(`/bills/${savedBill._id}/print`, { bill_data: savedBill });
        setPreviewText(printRes.data.preview_text);
        setPrintOpen(true);
      }
      clearBill();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save bill');
    } finally {
      setSaving(false);
    }
  };

  const filteredSearch = searchQuery.trim()
    ? items.filter((i) => {
        const q = searchQuery.toLowerCase();
        return (
          i.canonical_name.toLowerCase().includes(q) ||
          (i.aliases || []).some((a) => a.toLowerCase().includes(q))
        );
      })
    : items.slice(0, 12);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 grid lg:grid-cols-12 gap-6">
        {/* Left: Voice Control & Item Search */}
        <div className="lg:col-span-5 space-y-5">
          {/* Voice Recognition Card */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-orange-500" />
                <h2 className="font-extrabold text-gray-900">AI Voice Billing</h2>
              </div>
              <select
                value={voice.currentLang}
                onChange={(e) => voice.setCurrentLang(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-bold bg-gray-50"
              >
                {voice.availableLanguages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col items-center py-4">
              <button
                onClick={voice.toggleListening}
                disabled={!voice.supported}
                className={`w-24 h-24 rounded-full flex items-center justify-center text-white shadow-lg transition ${
                  voice.isListening
                    ? 'bg-red-500 mic-pulse'
                    : 'bg-gradient-to-br from-orange-500 to-amber-500 hover:scale-105'
                } disabled:opacity-40`}
              >
                {voice.isListening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
              </button>
              <p className="text-xs font-bold text-gray-600 mt-3">
                {!voice.supported
                  ? 'Web Speech API not supported in this browser — use text input below'
                  : voice.isListening
                    ? 'Listening... Speak item + quantity (e.g. "kanda 5 kilo")'
                    : 'Tap microphone to start continuous voice billing'}
              </p>
              {voice.transcript && (
                <div className="mt-3 px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 text-sm font-semibold text-orange-800">
                  “{voice.transcript}”
                </div>
              )}
              {lastFeedback && (
                <p className="mt-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg">
                  {lastFeedback}
                </p>
              )}
            </div>

            {/* Voice Command Simulator / Quick Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                processSpeech(manualText, voice.currentLang);
                setManualText('');
              }}
              className="flex gap-2"
            >
              <input
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder='Type voice command: e.g. "batata 5 kg"'
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-sm font-bold flex items-center gap-1"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => processSpeech(phrase, voice.currentLang)}
                  className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-orange-100 text-gray-700 hover:text-orange-700 text-[11px] font-semibold transition"
                >
                  {phrase}
                </button>
              ))}
            </div>
          </div>

          <DisambiguationCard
            data={disambiguation}
            onSelect={(item, qty, unit) => {
              addItem(item, qty, unit);
              setDisambiguation(null);
              toast.success(`Added ${item.canonical_name}`);
            }}
            onDismiss={() => setDisambiguation(null)}
          />

          {/* Manual Item Search */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-xs space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inventory by name or alias..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
              {filteredSearch.map((item) => (
                <button
                  key={item.item_id}
                  onClick={() => {
                    addItem(item, 1, item.base_unit);
                    toast.success(`+1 ${item.base_unit} ${item.canonical_name}`);
                  }}
                  className="text-left p-2.5 rounded-xl border border-gray-200 hover:border-orange-400 hover:bg-orange-50/50 transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-gray-900 truncate">{item.canonical_name}</p>
                    <p className="text-[11px] text-gray-500">
                      {formatPrice(item.unit_rate)}/{item.base_unit}
                    </p>
                  </div>
                  <Plus className="w-4 h-4 text-orange-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Active Bill Table & Checkout */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 shadow-xs flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h1 className="text-xl font-black text-gray-900">Active Counter Bill</h1>
                <p className="text-xs text-gray-500">{lines.length} line items</p>
              </div>
              {lines.length > 0 && (
                <button
                  onClick={clearBill}
                  className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear Bill
                </button>
              )}
            </div>

            {/* Customer & Payment Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                className="px-3 py-2 rounded-xl border border-gray-300 text-sm"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (Optional)"
                className="px-3 py-2 rounded-xl border border-gray-300 text-sm"
              />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-300 text-sm font-semibold bg-white"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="credit">Credit / Khata</option>
              </select>
            </div>

            {/* Bill Lines Table */}
            <div className="border border-gray-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3 text-left">Item</th>
                    <th className="px-3 py-3 text-center">Qty</th>
                    <th className="px-3 py-3 text-right">Rate</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-2 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lines.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-gray-400 text-sm">
                        Speak into the mic or click an item to start billing.
                      </td>
                    </tr>
                  ) : (
                    lines.map((l) => (
                      <tr key={l.item_id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-bold text-gray-900">{l.canonical_name}</p>
                          <p className="text-[11px] text-gray-500">Base: {l.base_unit}</p>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              step="0.25"
                              min="0.01"
                              value={l.qty_in_base_units}
                              onChange={(e) => updateLineQty(l.item_id, e.target.value)}
                              className="w-20 px-2 py-1 rounded-lg border border-gray-300 text-center font-bold text-sm"
                            />
                            <span className="text-xs text-gray-500">{l.unit_at_entry}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right text-gray-600">{formatPrice(l.rate_at_sale)}</td>
                        <td className="px-4 py-3 text-right font-extrabold text-gray-900">{formatPrice(l.line_total)}</td>
                        <td className="px-2 py-3 text-right">
                          <button onClick={() => removeLine(l.item_id)} className="text-gray-400 hover:text-red-500 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals & Actions */}
          <div className="border-t border-gray-200 pt-4 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase">GST %</label>
                <input
                  type="number"
                  min="0"
                  max="28"
                  value={gstPct}
                  onChange={(e) => setGstPct(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 font-semibold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-gray-500 uppercase">Discount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 font-semibold"
                />
              </div>
              <div className="col-span-2 flex flex-col justify-end text-right">
                <p className="text-xs text-gray-500">Subtotal: {formatPrice(subtotal)} • GST: {formatPrice(gstAmount)}</p>
                <p className="text-2xl font-black text-orange-600">{formatPrice(grandTotal)}</p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                onClick={() => handleSaveAndPrint(false)}
                disabled={saving || lines.length === 0}
                className="py-3.5 rounded-xl border-2 border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white font-bold flex items-center justify-center gap-2 transition disabled:opacity-40"
              >
                <Save className="w-4 h-4" />
                Save Bill Only
              </button>
              <button
                onClick={() => handleSaveAndPrint(true)}
                disabled={saving || lines.length === 0}
                className="py-3.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-40"
              >
                <Printer className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save & Print Thermal Receipt'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <PrintPreviewModal open={printOpen} previewText={previewText} onClose={() => setPrintOpen(false)} />
    </div>
  );
}
