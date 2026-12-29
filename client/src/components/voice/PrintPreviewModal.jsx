import React from 'react';
import { Printer, X, Copy } from 'lucide-react';
import toast from 'react-hot-toast';

export default function PrintPreviewModal({ open, previewText, onClose }) {
  if (!open) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(previewText || '');
    toast.success('Receipt text copied!');
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=420,height=640');
    if (!win) return;
    win.document.write(`
      <html>
        <head><title>Thermal Receipt</title></head>
        <body style="font-family: monospace; white-space: pre; font-size: 13px; padding: 16px;">${previewText}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-orange-500" />
            <h3 className="font-bold text-gray-900">Thermal Receipt Preview (42-Col)</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 bg-gray-100 flex justify-center">
          <pre className="bg-white p-4 rounded-xl border border-gray-200 shadow-inner font-mono text-xs leading-relaxed text-gray-900 overflow-x-auto max-h-96">
            {previewText}
          </pre>
        </div>

        <div className="px-5 py-4 border-t border-gray-200 flex items-center justify-end gap-2.5">
          <button
            onClick={handleCopy}
            className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
          >
            <Copy className="w-4 h-4" />
            Copy
          </button>
          <button
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
