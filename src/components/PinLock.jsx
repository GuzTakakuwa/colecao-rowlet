import { useState, useRef, useEffect } from 'react'
import './PinLock.css'

const PIN_HASH = '30f188a6ce797fb8e771575216f5d2c4d95aa4e699f965c6d669559bde0d1578'
const PIN_LENGTH = 6

async function hashPin(pin) {
  const encoder = new TextEncoder()
  const data = encoder.encode(pin)
  const buffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export function PinLock({ onUnlock }) {
  const [digits, setDigits] = useState(Array(PIN_LENGTH).fill(''))
  const [error, setError] = useState(false)
  const inputRefs = useRef([])

  useEffect(() => {
    inputRefs.current[0]?.focus()
  }, [])

  async function handleChange(index, value) {
    if (!/^\d?$/.test(value)) return

    const next = [...digits]
    next[index] = value
    setDigits(next)
    setError(false)

    if (value && index < PIN_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus()
    }

    if (value && index === PIN_LENGTH - 1) {
      const pin = next.join('')
      const hash = await hashPin(pin)
      if (hash === PIN_HASH) {
        sessionStorage.setItem('rowlet-unlocked', 'true')
        onUnlock()
      } else {
        setError(true)
        setDigits(Array(PIN_LENGTH).fill(''))
        setTimeout(() => inputRefs.current[0]?.focus(), 100)
      }
    }
  }

  function handleKeyDown(index, e) {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  function handlePaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH)
    if (pasted.length === PIN_LENGTH) {
      const next = pasted.split('')
      setDigits(next)
      handleChange(PIN_LENGTH - 1, next[PIN_LENGTH - 1])
    }
  }

  return (
    <div className="pin-lock">
      <div className="pin-card">
        <img src="/rowlet-favicon.svg" alt="Rowlet" className="pin-icon" />
        <h1>Coleção Rowlet</h1>
        <p className="pin-subtitle">Digite o PIN para acessar</p>

        <div className="pin-inputs" onPaste={handlePaste}>
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => (inputRefs.current[i] = el)}
              type="tel"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              className={`pin-digit ${error ? 'pin-error' : ''}`}
              autoComplete="off"
            />
          ))}
        </div>

        {error && <p className="pin-error-msg">PIN incorreto</p>}
      </div>
    </div>
  )
}
