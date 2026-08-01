import { useState, useEffect, useCallback, useRef } from 'react'
import client from '../api/client'

export default function useItems() {
  const [items, setItems]     = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const cacheRef              = useRef([])

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true)
      const res    = await client.get('/items')
      cacheRef.current = res.data
      setItems(res.data)
      setError(null)
    } catch (err) {
      setError('Failed to load items')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchItems() }, [fetchItems])

  // Client-side fuzzy search — O(n) across all items+aliases, fast enough for 1000 items
  const searchItems = useCallback((query) => {
    if (!query || query.trim().length < 1) return []
    const q = query.toLowerCase().trim()
    const scored = []

    for (const item of cacheRef.current) {
      let best = 0
      // Canonical name
      const cn = item.canonical_name.toLowerCase()
      if (cn.includes(q)) best = Math.max(best, q.length / cn.length + 0.5)
      // Aliases
      for (const alias of (item.aliases || [])) {
        const a = alias.toLowerCase()
        if (a.includes(q)) best = Math.max(best, q.length / a.length + (a.startsWith(q) ? 0.3 : 0.1))
        if (a === q)        best = 1.0
      }
      if (best > 0) scored.push({ item, score: best })
    }

    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(s => s.item)
  }, [])

  // Get a single item by id (from cache)
  const getItem = useCallback((id) => {
    return cacheRef.current.find(i => i.item_id === id) || null
  }, [])

  return { items, loading, error, searchItems, getItem, refresh: fetchItems }
}
