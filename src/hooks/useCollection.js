import { useState, useCallback } from 'react'

const STORAGE_KEY = 'rowlet-collection'

function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? new Set(JSON.parse(stored)) : new Set()
  } catch {
    return new Set()
  }
}

function saveToStorage(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]))
}

export function useCollection() {
  const [ownedIds, setOwnedIds] = useState(() => loadFromStorage())

  const toggleOwned = useCallback((cardId) => {
    setOwnedIds((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) {
        next.delete(cardId)
      } else {
        next.add(cardId)
      }
      saveToStorage(next)
      return next
    })
  }, [])

  const exportCollection = useCallback(() => {
    return JSON.stringify([...ownedIds])
  }, [ownedIds])

  const importCollection = useCallback((jsonString) => {
    try {
      const ids = JSON.parse(jsonString)
      if (Array.isArray(ids)) {
        const next = new Set(ids)
        setOwnedIds(next)
        saveToStorage(next)
      }
    } catch {
      console.error('Invalid collection JSON')
    }
  }, [])

  return { ownedIds, toggleOwned, exportCollection, importCollection }
}
