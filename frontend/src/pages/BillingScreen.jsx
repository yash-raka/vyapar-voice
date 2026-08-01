import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import useVoice from '../hooks/useVoice'
import useBill from '../hooks/useBill'
import useItems from '../hooks/useItems'
import { parseTranscript } from '../utils/voiceParser'
import client from '../api/client'

import BillTable from '../components/BillTable'
import MicButton from '../components/MicButton'
import ItemSearch from '../components/ItemSearch'
import DisambiguationCard from '../components/DisambiguationCard'
import PrintPreview from '../components/PrintPreview'
import ConfirmDialog from '../components/ConfirmDialog'

export default function BillingScreen() {
  const { user, logout } = useAuth()
  const { items, refresh: refreshItems } = useItems()
  const bill = useBill()

  const [ambiguous, setAmbiguous] = useState(null)
  const [printText, setPrintText] = useState(null)
  const [confirm,   setConfirm]   = useState(null)
  const [toast,     setToast]     = useState(null)
  const [saving,    setSaving]    = useState(false)

  // Auto-refresh items when billing screen mounts to get any admin changes
  useEffect(() => { refreshItems() }, [refreshItems])

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // ── Voice Handling ────────────────────────────────────────────────────────
  const handleVoiceResult = async (rawText) => {
    if (!rawText.trim()) return

    const res = parseTranscript(rawText, items)

    // Log the utterance to the backend immediately (don't block UI)
    client.post('/logs', {
      raw_text: rawText,
      matched: res.type === 'match' || res.type === 'ambiguous',
      item_id: res.type === 'match' ? res.item.item_id : null
    }).catch(() => {})

    if (res.type === 'discard') {
      // Ignored silently per requirements, maybe subtle visual cue later
      return
    }

    if (res.type === 'command') {
      if (res.command === 'remove_last') bill.removeLastLine()
      if (res.command === 'clear_bill')  handleClearBill()
      if (res.command === 'remove_item') {
        bill.removeLineByItemId(res.item.item_id)
        showToast(`Removed ${res.item.canonical_name}`)
      }
      return
    }

    if (res.type === 'ambiguous') {
      setAmbiguous(res) // Show disambiguation card
      return
    }

    if (res.type === 'match') {
      bill.addLine(res.item, res.qty_in_base_units, res.unit, res.rate)
    }
  }

  const voice = useVoice({ onResult: handleVoiceResult })

  // ── Actions ───────────────────────────────────────────────────────────────
  const handleClearBill = () => {
    if (bill.lines.length === 0) return
    setConfirm({
      title: 'Clear Bill',
      message: 'Are you sure you want to clear all items from the current bill?',
      confirmLabel: 'Clear Bill',
      danger: true,
      onConfirm: () => {
        bill.clearBill()
        setConfirm(null)
      }
    })
  }

  const handleConfirmAndPrint = async () => {
    if (bill.lines.length === 0) {
      showToast('Bill is empty', 'error')
      return
    }
    setSaving(true)
    try {
      // 1. Save bill to DB
      const res = await client.post('/bills', {
        line_items: bill.lines,
        total: bill.total,
        status: 'confirmed' // Or 'printed' based on print logic
      })
      const savedBill = res.data
      bill.setBillId(savedBill.bill_id)

      // 2. Generate print preview
      const printRes = await client.post('/print', { bill_data: savedBill })
      setPrintText(printRes.data.preview_text)
    } catch (e) {
      showToast('Failed to save bill', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onPrintModalClose = () => {
    setPrintText(null)
    bill.clearBill() // Clear bill after printing to prepare for next customer
    showToast('Ready for next bill')
  }

  // ── Manual Item Selection ─────────────────────────────────────────────────
  const handleManualSelect = (item) => {
    // Default to 1 base unit for manual entry, user can edit in table
    bill.addLine(item, 1, item.base_unit, item.unit_rate)
  }

  return (
    <div className="billing-page">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="billing-header">
        <div className="billing-logo">
          <span>🏪</span> VoiceBill
        </div>
        <div className="billing-header-right">
          <div className="billing-user-badge">
            <span className="user-icon">👤</span>
            <span className="user-name">{user?.username}</span>
            <span className="user-role">({user?.role})</span>
          </div>
          <button className="btn btn-ghost" onClick={logout}>Logout</button>
        </div>
      </header>

      {/* ── Main Split View ──────────────────────────────────────────────── */}
      <div className="billing-content">

        {/* LEFT PANEL: Bill Table */}
        <div className="billing-left">
          <div className="bill-panel">
            <div className="bill-panel-header">
              <h2>Current Bill</h2>
              <span className="bill-count">{bill.lines.length} items</span>
            </div>

            <div className="bill-table-container">
              <BillTable
                lines={bill.lines}
                onUpdate={bill.updateLine}
                onRemove={bill.removeLine}
                items={items}
              />
            </div>

            <div className="bill-footer">
              <div className="bill-totals">
                <span className="total-label">Grand Total</span>
                <span className="total-amount">₹{bill.total.toFixed(2)}</span>
              </div>
              <div className="bill-actions">
                <button
                  className="btn btn-ghost"
                  onClick={handleClearBill}
                  disabled={bill.lines.length === 0}
                >
                  Clear Bill
                </button>
                <button
                  className="btn btn-success btn-large"
                  onClick={handleConfirmAndPrint}
                  disabled={bill.lines.length === 0 || saving}
                >
                  {saving ? 'Saving...' : 'Confirm & Print'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Voice & Manual Entry */}
        <div className="billing-right">
          <div className="voice-panel">
            <div className="voice-header">
              <h3>Voice Order</h3>
              <select
                className="lang-select"
                value={voice.currentLang}
                onChange={e => voice.setCurrentLang(e.target.value)}
              >
                <option value="mr-IN">Marathi (mr-IN)</option>
                <option value="hi-IN">Hindi (hi-IN)</option>
                <option value="en-IN">English (en-IN)</option>
              </select>
            </div>

            <div className="mic-container">
              <MicButton
                isListening={voice.isListening}
                onToggle={voice.toggleListening}
                supported={voice.supported}
              />
            </div>

            <div className="transcript-box">
              <span className="transcript-label">Live Transcript:</span>
              <div className="transcript-text">
                {voice.transcript || <span className="placeholder">Say "Batata 5 kilo" or "Clear bill"</span>}
              </div>
            </div>

            <div className="manual-entry-divider">
              <span>OR</span>
            </div>

            <div className="manual-entry-panel">
              <label>Manual Entry (Search)</label>
              <ItemSearch
                items={items}
                onSelect={handleManualSelect}
                placeholder="Type item name..."
              />
            </div>
          </div>
        </div>

      </div>

      {/* ── Modals & Overlays ────────────────────────────────────────────── */}
      {ambiguous && (
        <DisambiguationCard
          candidates={ambiguous.candidates}
          qty={ambiguous.qty}
          unit={ambiguous.unit}
          onSelect={(item) => {
            const unit = ambiguous.unit || item.base_unit
            // need to re-convert qty to base units based on the *selected* item
            const conv = item.unit_conversions || {}
            let qtyInBase = ambiguous.qty
            if (unit !== item.base_unit && conv[unit] !== undefined) qtyInBase = ambiguous.qty * conv[unit]
            else if (unit === 'gram' && item.base_unit === 'kg') qtyInBase = ambiguous.qty / 1000
            else if (unit === 'kg' && item.base_unit === 'gram') qtyInBase = ambiguous.qty * 1000

            bill.addLine(item, qtyInBase, unit, item.unit_rate)
            setAmbiguous(null)
            // auto-resume listening if it was paused
            if (!voice.isListening) voice.startListening()
          }}
          onDismiss={() => {
            setAmbiguous(null)
            if (!voice.isListening) voice.startListening()
          }}
        />
      )}

      {printText && (
        <PrintPreview
          previewText={printText}
          onClose={onPrintModalClose}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          danger={confirm.danger}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  )
}
