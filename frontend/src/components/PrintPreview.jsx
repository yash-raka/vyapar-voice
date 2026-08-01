import React from 'react'

export default function PrintPreview({ previewText, onClose, onPrint }) {
  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=400,height=600')
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt</title>
          <style>
            body { font-family: 'Courier New', monospace; font-size: 12px; margin: 16px; }
            pre { white-space: pre-wrap; }
          </style>
        </head>
        <body>
          <pre>${previewText}</pre>
          <script>window.onload = () => { window.print(); window.close(); }<\/script>
        </body>
      </html>
    `)
    win.document.close()
    onPrint?.()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box print-preview-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🧾 Receipt Preview</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="receipt-container">
          <pre className="receipt-text">{previewText}</pre>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
          <button className="btn btn-success" onClick={handlePrint}>
            🖨️ Print / Save
          </button>
        </div>
        <p className="print-note">
          Tip: Connect an ESC/POS printer later — click "Print / Save" to print via browser for now.
        </p>
      </div>
    </div>
  )
}
