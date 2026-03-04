import { useRef } from 'react'
import './ImportExport.css'

export function ImportExport({ onExport, onImport }) {
  const fileRef = useRef(null)

  function handleExport() {
    const json = onExport()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rowlet-collection.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImport(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      onImport(ev.target.result)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="import-export">
      <button className="ie-btn export-btn" onClick={handleExport}>
        Exportar Colecao
      </button>
      <button className="ie-btn import-btn" onClick={() => fileRef.current?.click()}>
        Importar Colecao
      </button>
      <input
        ref={fileRef}
        type="file"
        accept=".json"
        onChange={handleImport}
        style={{ display: 'none' }}
      />
    </div>
  )
}
