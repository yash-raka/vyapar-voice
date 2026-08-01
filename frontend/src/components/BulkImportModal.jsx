import React, { useState, useRef, useCallback } from 'react'
import client from '../api/client'

// ── CSV parser (handles quoted fields & variable alias columns) ───────────────
function parseCSV(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim())
  if (lines.length < 2) throw new Error('CSV must have a header row and at least one data row')

  // Parse a single CSV line respecting quoted fields
  const parseLine = (line) => {
    const fields = []
    let cur = '', inQ = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++ }
        else inQ = !inQ
      } else if (ch === ',' && !inQ) {
        fields.push(cur); cur = ''
      } else {
        cur += ch
      }
    }
    fields.push(cur)
    return fields.map(f => f.trim())
  }

  const header = parseLine(lines[0]).map(h => h.toLowerCase())
  const nameIdx = header.indexOf('canonical_name')
  const unitIdx = header.indexOf('base_unit')
  const rateIdx = header.indexOf('unit_rate')
  const convIdx = header.indexOf('unit_conversions')

  if (nameIdx === -1 || unitIdx === -1 || rateIdx === -1)
    throw new Error('CSV must have columns: canonical_name, base_unit, unit_rate')

  // Alias columns = everything after unit_conversions (or after unit_rate if no conv col)
  const aliasStart = Math.max(nameIdx, unitIdx, rateIdx, convIdx) + 1

  return lines.slice(1).map((line, i) => {
    const f = parseLine(line)
    const conv_raw = convIdx >= 0 ? (f[convIdx] || '').trim() : ''
    let unit_conversions = {}
    if (conv_raw) {
      try { unit_conversions = JSON.parse(conv_raw) } catch {
        throw new Error(`Row ${i + 2}: unit_conversions is not valid JSON — got: ${conv_raw}`)
      }
    }
    const aliases = f.slice(aliasStart).filter(Boolean)
    return {
      canonical_name:  f[nameIdx] || '',
      base_unit:       f[unitIdx] || 'kg',
      unit_rate:       f[rateIdx] !== undefined ? Number(f[rateIdx]) : '',
      unit_conversions,
      aliases,
    }
  }).filter(r => r.canonical_name)  // skip blank rows
}

// ── JSON parser ───────────────────────────────────────────────────────────────
function parseJSON(text) {
  const data = JSON.parse(text)
  if (!Array.isArray(data)) throw new Error('JSON must be an array of item objects')
  return data
}

// ── Sample file generators ────────────────────────────────────────────────────
const SAMPLE_CSV = `canonical_name,base_unit,unit_rate,unit_conversions,aliases
बटाटा,kg,25,,batata,aloo,potato
तांदूळ,kg,55,"{""bag"":50}",tandul,chawal,rice
साखर,kg,42,,sakhar,chini,sugar`

const SAMPLE_JSON = JSON.stringify([
  { canonical_name: 'बटाटा',  base_unit: 'kg', unit_rate: 25, unit_conversions: {},          aliases: ['batata','aloo','potato'] },
  { canonical_name: 'तांदूळ', base_unit: 'kg', unit_rate: 55, unit_conversions: { bag: 50 }, aliases: ['tandul','chawal','rice'] },
  { canonical_name: 'साखर',   base_unit: 'kg', unit_rate: 42, unit_conversions: {},          aliases: ['sakhar','chini','sugar'] },
], null, 2)

function downloadText(filename, content) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function BulkImportModal({ onClose, onSuccess }) {
  const [dragging,   setDragging]   = useState(false)
  const [parsed,     setParsed]     = useState(null)   // { rows, filename }
  const [parseError, setParseError] = useState(null)
  const [importing,  setImporting]  = useState(false)
  const [result,     setResult]     = useState(null)   // { imported, updated, errors }
  const fileRef = useRef(null)

  const processFile = useCallback((file) => {
    setParseError(null); setParsed(null); setResult(null)
    if (!file) return

    const ext = file.name.split('.').pop().toLowerCase()
    if (!['csv', 'json'].includes(ext)) {
      setParseError('Only .csv and .json files are supported'); return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const text = e.target.result
        const rows = ext === 'csv' ? parseCSV(text) : parseJSON(text)
        if (rows.length === 0) { setParseError('No valid rows found in file'); return }
        setParsed({ rows, filename: file.name })
      } catch (err) {
        setParseError(err.message)
      }
    }
    reader.readAsText(file, 'utf-8')
  }, [])

  const handleDrop = (e) => {
    e.preventDefault(); setDragging(false)
    processFile(e.dataTransfer.files[0])
  }

  const handleFileInput = (e) => processFile(e.target.files[0])

  const handleImport = async () => {
    if (!parsed) return
    setImporting(true)
    try {
      const res = await client.post('/items/bulk-import', { items: parsed.rows })
      setResult(res.data)
      onSuccess()
    } catch (err) {
      setParseError(err.response?.data?.error || 'Import failed — check console')
    } finally {
      setImporting(false)
    }
  }

  const resetFile = () => {
    setParsed(null); setParseError(null); setResult(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box import-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-header">
          <div>
            <h3>⬆ Bulk Import Items</h3>
            <p className="import-subtitle">Upload a CSV or JSON file to add or update items</p>
          </div>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        {/* Sample downloads */}
        <div className="import-samples">
          <span className="import-samples-label">Download sample:</span>
          <button className="btn btn-sm btn-ghost import-sample-btn"
            onClick={() => downloadText('sample_items.csv', SAMPLE_CSV)}>
            📄 sample_items.csv
          </button>
          <button className="btn btn-sm btn-ghost import-sample-btn"
            onClick={() => downloadText('sample_items.json', SAMPLE_JSON)}>
            📋 sample_items.json
          </button>
        </div>

        {/* Result view — shown after import */}
        {result ? (
          <div className="import-result">
            <div className="import-result-badges">
              <div className="result-badge result-badge--added">
                <span className="result-badge-icon">✅</span>
                <span className="result-badge-num">{result.imported}</span>
                <span className="result-badge-label">Added</span>
              </div>
              <div className="result-badge result-badge--updated">
                <span className="result-badge-icon">✏️</span>
                <span className="result-badge-num">{result.updated}</span>
                <span className="result-badge-label">Updated</span>
              </div>
              {result.errors?.length > 0 && (
                <div className="result-badge result-badge--error">
                  <span className="result-badge-icon">⚠️</span>
                  <span className="result-badge-num">{result.errors.length}</span>
                  <span className="result-badge-label">Skipped</span>
                </div>
              )}
            </div>

            {result.errors?.length > 0 && (
              <div className="import-errors">
                <p className="import-errors-title">Skipped rows:</p>
                {result.errors.map((e, i) => (
                  <div key={i} className="import-error-row">
                    <span className="error-row-num">Row {e.row}</span>
                    {e.name && <span className="error-row-name">{e.name}</span>}
                    <span className="error-row-msg">{e.error}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={resetFile}>Import Another File</button>
              <button className="btn btn-success" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            {/* Drop zone — hidden once file is parsed */}
            {!parsed && (
              <div
                className={`import-dropzone ${dragging ? 'import-dropzone--drag' : ''}`}
                onDragOver={e => { e.preventDefault(); setDragging(true) }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
              >
                <div className="dropzone-icon">📂</div>
                <p className="dropzone-primary">Drop your CSV or JSON file here</p>
                <p className="dropzone-secondary">or click to browse</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.json"
                  style={{ display: 'none' }}
                  onChange={handleFileInput}
                />
              </div>
            )}

            {/* Parse error */}
            {parseError && (
              <div className="import-parse-error">
                <span>⚠️</span> {parseError}
              </div>
            )}

            {/* Preview table */}
            {parsed && (
              <div className="import-preview">
                <div className="import-preview-header">
                  <span className="import-preview-filename">📄 {parsed.filename}</span>
                  <span className="import-preview-count">{parsed.rows.length} rows ready</span>
                  <button className="btn btn-sm btn-ghost" onClick={resetFile}>✕ Change file</button>
                </div>

                <div className="import-preview-table-wrap">
                  <table className="import-preview-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Name</th>
                        <th>Unit</th>
                        <th>Rate ₹</th>
                        <th>Conversions</th>
                        <th>Aliases</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.rows.slice(0, 8).map((row, i) => (
                        <tr key={i}>
                          <td className="preview-num">{i + 1}</td>
                          <td className="preview-name">{row.canonical_name}</td>
                          <td>{row.base_unit}</td>
                          <td>₹{row.unit_rate}</td>
                          <td className="preview-conv">
                            {Object.keys(row.unit_conversions || {}).length
                              ? JSON.stringify(row.unit_conversions)
                              : '—'}
                          </td>
                          <td className="preview-aliases">
                            {(row.aliases || []).slice(0, 4).join(', ')}
                            {(row.aliases || []).length > 4 && ` +${row.aliases.length - 4}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsed.rows.length > 8 && (
                    <p className="preview-more">… and {parsed.rows.length - 8} more rows</p>
                  )}
                </div>

                <div className="modal-actions">
                  <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
                  <button
                    className="btn btn-primary"
                    onClick={handleImport}
                    disabled={importing}
                  >
                    {importing ? 'Importing…' : `Import ${parsed.rows.length} items`}
                  </button>
                </div>
              </div>
            )}

            {/* Idle — no file yet, no error */}
            {!parsed && !parseError && (
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
