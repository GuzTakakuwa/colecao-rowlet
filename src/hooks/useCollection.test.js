import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { useCollection } from './useCollection'

describe('useCollection', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('starts with empty collection', () => {
    const { result } = renderHook(() => useCollection())
    expect(result.current.ownedIds).toEqual(new Set())
  })

  it('adds a card to collection', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
  })

  it('removes a card from collection', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    act(() => result.current.toggleOwned('en-sm1-9'))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(false)
  })

  it('persists to localStorage', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))

    const stored = JSON.parse(localStorage.getItem('rowlet-collection'))
    expect(stored).toContain('en-sm1-9')
  })

  it('loads from localStorage on mount', () => {
    localStorage.setItem('rowlet-collection', JSON.stringify(['en-sm1-9', 'pt-sm1-9']))
    const { result } = renderHook(() => useCollection())
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
    expect(result.current.ownedIds.has('pt-sm1-9')).toBe(true)
  })

  it('exports collection as JSON string', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.toggleOwned('en-sm1-9'))
    const json = result.current.exportCollection()
    expect(JSON.parse(json)).toContain('en-sm1-9')
  })

  it('imports collection from JSON string', () => {
    const { result } = renderHook(() => useCollection())
    act(() => result.current.importCollection(JSON.stringify(['en-sm1-9', 'pt-sm1-9'])))
    expect(result.current.ownedIds.has('en-sm1-9')).toBe(true)
    expect(result.current.ownedIds.has('pt-sm1-9')).toBe(true)
  })
})
