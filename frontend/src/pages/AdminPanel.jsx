import React, { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../context/AuthContext'
import client from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import BulkImportModal from '../components/BulkImportModal'

const EMPTY_FORM = {
  canonical_name: '', base_unit: 'kg', unit_rate: '',
  unit_conversions_text: '', aliases_text: '', active: true
}

export default function AdminPanel() {
  const { user, logout }  = useAuth()
  const [tab,       setTab]       = useState('items')
  const [items,     setItems]     = useState([])
  const [logs,      setLogs]      = useState([])
  const [search,    setSearch]    = useState('')
  const [showForm,  setShowForm]  = useState(false)
  const [editItem,  setEditItem]  = useState(null)   // null = new item
  const [form,      setForm]      = useState(EMPTY_FORM)
  const [confirm,    setConfirm]   = useState(null)
  const [toast,      setToast]     = useState(null)
  const [saving,     setSaving]    = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [logFilter, setLogFilter] = useState('all')

  // ── Fetch items (including inactive) ──────────────────────────────────────
  const fetchItems = useCallback(async () => {
    try {
      const res = await client.get('/items/all')
      setItems(res.data)
    } catch (e) {
      showToast('Failed to load items', 'error')
    }
  }, [])

  const fetchLogs = useCallback(async () => {
    try {
      const params = logFilter === 'all' ? {} : { matched: logFilter === 'matched' }
      const res    = await client.get('/logs', { params })
      setLogs(res.data)
    } catch (e) {
      showToast('Failed to load logs', 'error')
    }
  }, [logFilter])

  useEffect(() => { fetchItems() }, [fetchItems])
  useEffect(() => { if (tab === 'logs') fetchLogs() }, [tab, fetchLogs])

  // ── Toast helper ──────────────────────────────────────────────────────────
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // ── Form helpers ──────────────────────────────────────────────────────────
  const openNew = () => {
    setEditItem(null)
    setForm(EMPTY_FORM)
    setShowForm(true)
  }

  const openEdit = (item) => {
    setEditItem(item)
    setForm({
      canonical_name:       item.canonical_name,
      base_unit:            item.base_unit,
      unit_rate:            item.unit_rate,
      unit_conversions_text: JSON.stringify(item.unit_conversions || {}),
      aliases_text:         (item.aliases || []).join(', '),
      active:               item.active,
    })
    setShowForm(true)
  }

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSave = async () => {
    if (!form.canonical_name.trim() || !form.unit_rate) {
      showToast('Name and rate are required', 'error'); return
    }
    let unit_conversions = {}
    try {
      if (form.unit_conversions_text.trim())
        unit_conversions = JSON.parse(form.unit_conversions_text)
    } catch {
      showToast('Invalid unit conversions JSON', 'error'); return
    }
    const aliases = form.aliases_text.split(',').map(a => a.trim()).filter(Boolean)

    setSaving(true)
    try {
      const payload = {
        canonical_name: form.canonical_name.trim(),
        base_unit:      form.base_unit,
        unit_rate:      parseFloat(form.unit_rate),
        unit_conversions,
        aliases,
        active:         form.active,
      }
      if (editItem) await client.put(`/items/${editItem.item_id}`, payload)
      else          await client.post('/items', payload)

      showToast(editItem ? 'Item updated!' : 'Item added!')
      setShowForm(false)
      fetchItems()
    } catch (e) {
      showToast(e.response?.data?.error || 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = (item) => {
    setConfirm({
      title:        'Deactivate Item',
      message:      `Deactivate "${item.canonical_name}"? It won't appear in billing, but its data is preserved.`,
      confirmLabel: 'Deactivate',
      danger:       true,
      onConfirm:    async () => {
        try {
          await client.delete(`/items/${item.item_id}`)
          showToast('Item deactivated')
          fetchItems()
        } catch (e) {
          showToast('Delete failed', 'error')
        }
        setConfirm(null)
      }
    })
  }

  const handleRestore = async (item) => {
    try {
      await client.put(`/items/${item.item_id}`, { active: true })
      showToast('Item restored!')
      fetchItems()
    } catch {
      showToast('Restore failed', 'error')
    }
  }

  // ── Filtered items ─────────────────────────────────────────────────────────
  const filtered = items.filter(i =>
    !search || i.canonical_name.toLowerCase().includes(search.toLowerCase()) ||
    (i.aliases || []).some(a => a.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="admin-page">
      {/* ── Sidebar / Header ─────────────────────────────────────────────── */}
      <header className="admin-header">
        <div className="admin-logo">
          <span>🏪</span>
          <div>
            <span className="admin-title">VoiceBill</span>
            <span className="admin-subtitle">Admin Panel</span>
          </div>
        </div>
        <div className="admin-header-right">
          <span className="admin-user">👤 {user?.username}</span>
          <button className="btn btn-ghost" onClick={logout}>Logout</button>
        </div>
      </header>

      {/* ── Tabs ──────────────────────────────────────────────────────────── */}
      <div className="admin-tabs">
        <button id="tab-items" className={`tab-btn ${tab==='items'?'active':''}`} onClick={() => setTab('items')}>
          📦 Items ({items.length})
        </button>
        <button id="tab-logs" className={`tab-btn ${tab==='logs'?'active':''}`} onClick={() => setTab('logs')}>
          📋 Transcript Log
        </button>
      </div>

      <div className="admin-content">
        {/* ── Items Tab ───────────────────────────────────────────────────── */}
        {tab === 'items' && (
          <>
            <div className="items-toolbar">
              <input
                id="items-search"
                className="form-input search-input"
                placeholder="🔍 Search items or aliases…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <div className="toolbar-btn-group">
                <button
                  id="bulk-import-btn"
                  className="btn btn-ghost import-trigger-btn"
                  onClick={() => setShowImport(true)}
                >
                  ⬆ Import CSV / JSON
                </button>
                <button id="add-item-btn" className="btn btn-primary" onClick={openNew}>
                  + Add Item
                </button>
              </div>
            </div>

            <div className="items-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Unit</th>
                    <th>Rate (₹)</th>
                    <th>Aliases</th>
                    <th>Conversions</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(item => (
                    <tr key={item.item_id} className={!item.active ? 'row-inactive' : ''}>
                      <td className="td-name">{item.canonical_name}</td>
                      <td className="td-unit">{item.base_unit}</td>
                      <td className="td-rate">₹{item.unit_rate}</td>
                      <td className="td-aliases">
                        <div className="alias-list">
                          {(item.aliases || []).slice(0, 4).map(a => (
                            <span key={a} className="alias-chip">{a}</span>
                          ))}
                          {(item.aliases || []).length > 4 && (
                            <span className="alias-chip more">+{item.aliases.length - 4}</span>
                          )}
                        </div>
                      </td>
                      <td className="td-conv">
                        <code className="conv-text">
                          {Object.keys(item.unit_conversions || {}).length > 0
                            ? JSON.stringify(item.unit_conversions)
                            : '—'}
                        </code>
                      </td>
                      <td>
                        <span className={`status-badge ${item.active ? 'active' : 'inactive'}`}>
                          {item.active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="td-actions">
                        <button className="btn btn-sm btn-ghost" onClick={() => openEdit(item)}>Edit</button>
                        {item.active
                          ? <button className="btn btn-sm btn-danger-ghost" onClick={() => handleDelete(item)}>Deactivate</button>
                          : <button className="btn btn-sm btn-ghost"        onClick={() => handleRestore(item)}>Restore</button>
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ── Transcript Log Tab ──────────────────────────────────────────── */}
        {tab === 'logs' && (
          <>
            <div className="items-toolbar">
              <div className="log-filter-group">
                {['all','matched','unmatched'].map(f => (
                  <button
                    key={f}
                    className={`btn btn-sm ${logFilter===f ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setLogFilter(f)}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
              <button className="btn btn-ghost" onClick={fetchLogs}>↺ Refresh</button>
            </div>
            <div className="items-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Raw Text</th>
                    <th>Matched</th>
                    <th>Item</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0
                    ? <tr><td colSpan={4} className="empty-td">No log entries yet</td></tr>
                    : logs.map(l => (
                      <tr key={l.log_id} className={l.matched ? '' : 'row-unmatched'}>
                        <td className="td-ts">{new Date(l.timestamp).toLocaleString('en-IN')}</td>
                        <td className="td-raw"><code>{l.raw_text}</code></td>
                        <td>{l.matched ? '✅' : '❌'}</td>
                        <td>{l.item_name || '—'}</td>
                      </tr>
                    ))
                  }
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* ── Item Form Modal ────────────────────────────────────────────────── */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-box item-form-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editItem ? 'Edit Item' : 'Add New Item'}</h3>
              <button className="btn-icon" onClick={() => setShowForm(false)}>✕</button>
            </div>

            <div className="form-grid">
              <div className="form-group form-full">
                <label>Canonical Name *</label>
                <input name="canonical_name" className="form-input" value={form.canonical_name}
                  onChange={handleFormChange} placeholder="e.g. Batata (Potato)" />
              </div>

              <div className="form-group">
                <label>Base Unit *</label>
                <select name="base_unit" className="form-input" value={form.base_unit} onChange={handleFormChange}>
                  {['kg','gram','litre','piece','dozen','box','packet','bag'].map(u =>
                    <option key={u} value={u}>{u}</option>
                  )}
                </select>
              </div>

              <div className="form-group">
                <label>Rate per base unit (₹) *</label>
                <input name="unit_rate" className="form-input" type="number" min="0" step="0.5"
                  value={form.unit_rate} onChange={handleFormChange} placeholder="e.g. 25" />
              </div>

              <div className="form-group form-full">
                <label>Aliases (comma-separated, Marathi/Hindi/English)</label>
                <input name="aliases_text" className="form-input" value={form.aliases_text}
                  onChange={handleFormChange}
                  placeholder="batata, bataata, aloo, potato, बटाटा" />
              </div>

              <div className="form-group form-full">
                <label>Unit Conversions (JSON) <span className="label-hint">e.g. {"{'dozen':12}"}</span></label>
                <input name="unit_conversions_text" className="form-input font-mono"
                  value={form.unit_conversions_text}
                  onChange={handleFormChange} placeholder='{"dozen":12,"bag":50}' />
              </div>

              {editItem && (
                <div className="form-group form-inline">
                  <label>
                    <input name="active" type="checkbox" checked={form.active} onChange={handleFormChange} />
                    &nbsp;Active
                  </label>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : editItem ? 'Save Changes' : 'Add Item'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Import Modal ────────────────────────────────────────────── */}
      {showImport && (
        <BulkImportModal
          onClose={() => setShowImport(false)}
          onSuccess={() => { fetchItems(); showToast(`Import complete!`) }}
        />
      )}

      {/* ── Confirm Dialog ─────────────────────────────────────────────────── */}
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

      {/* ── Toast ──────────────────────────────────────────────────────────── */}
      {toast && (
        <div className={`toast toast-${toast.type}`}>{toast.msg}</div>
      )}
    </div>
  )
}
