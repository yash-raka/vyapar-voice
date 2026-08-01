import React, { useState, useRef, useEffect, useCallback } from 'react'

export default function ItemSearch({ items, onSelect, placeholder = 'Search item or alias…', autoFocus = false, onBlur }) {
  const [query,    setQuery]    = useState('')
  const [results,  setResults]  = useState([])
  const [open,     setOpen]     = useState(false)
  const [focused,  setFocused]  = useState(0)
  const inputRef = useRef(null)
  const listRef  = useRef(null)

  useEffect(() => { if (autoFocus && inputRef.current) inputRef.current.focus() }, [autoFocus])

  const search = useCallback((q) => {
    if (!q.trim()) { setResults([]); setOpen(false); return }
    const lower = q.toLowerCase().trim()
    const scored = []

    for (const item of (items || [])) {
      let best = 0
      const cn = item.canonical_name.toLowerCase()
      if (cn.startsWith(lower))         best = Math.max(best, 0.9)
      else if (cn.includes(lower))      best = Math.max(best, 0.7)

      for (const alias of (item.aliases || [])) {
        const a = alias.toLowerCase()
        if (a === lower)             best = 1.0
        else if (a.startsWith(lower)) best = Math.max(best, 0.85)
        else if (a.includes(lower))  best = Math.max(best, 0.65)
      }
      if (best > 0) scored.push({ item, score: best })
    }

    const sorted = scored.sort((a, b) => b.score - a.score).slice(0, 12).map(s => s.item)
    setResults(sorted)
    setOpen(sorted.length > 0)
    setFocused(0)
  }, [items])

  const handleChange = (e) => {
    setQuery(e.target.value)
    search(e.target.value)
  }

  const handleSelect = (item) => {
    onSelect(item)
    setQuery('')
    setResults([])
    setOpen(false)
  }

  const handleKey = (e) => {
    if (!open) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocused(f => Math.min(f + 1, results.length - 1)) }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setFocused(f => Math.max(f - 1, 0)) }
    if (e.key === 'Enter')     { e.preventDefault(); if (results[focused]) handleSelect(results[focused]) }
    if (e.key === 'Escape')    { setOpen(false); onBlur?.() }
  }

  const handleBlur = (e) => {
    // Delay to allow click on option
    setTimeout(() => { setOpen(false); onBlur?.() }, 150)
  }

  return (
    <div className="item-search">
      <div className="item-search-input-wrap">
        <span className="search-icon">🔍</span>
        <input
          ref={inputRef}
          id="item-search-input"
          className="item-search-input"
          type="text"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKey}
          onFocus={() => query && search(query)}
          onBlur={handleBlur}
          placeholder={placeholder}
          autoComplete="off"
        />
        {query && (
          <button className="search-clear" onClick={() => { setQuery(''); setResults([]); setOpen(false) }}>✕</button>
        )}
      </div>

      {open && (
        <ul ref={listRef} className="item-search-dropdown" role="listbox">
          {results.map((item, i) => (
            <li
              key={item.item_id}
              className={`item-search-option ${i === focused ? 'focused' : ''}`}
              role="option"
              onMouseDown={() => handleSelect(item)}
              onMouseEnter={() => setFocused(i)}
            >
              <span className="option-name">{item.canonical_name}</span>
              <span className="option-meta">
                <span className="option-unit">{item.base_unit}</span>
                <span className="option-rate">₹{item.unit_rate}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
