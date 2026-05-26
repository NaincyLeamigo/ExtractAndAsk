import { useState, useRef, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import ChatArea from './components/ChatArea'
import './App.css'

export default function App() {
  const [docState, setDocState] = useState({ fileId: null, collectionName: null, meta: null, filename: null })
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState('idle')

  const addMessage = (role, content, raw = null) => {
    setMessages(prev => [...prev, { id: Date.now() + Math.random(), role, content, raw, ts: new Date() }])
  }

  const handleUpload = useCallback(async (file) => {
    setUploadStatus('uploading')
    const formData = new FormData()
    formData.append('file', file)
    formData.append('team_id', '128e286a-c9b1-47fd-81d3-7f97a05677fb')
    try {
      const res = await fetch('https://builder-service.schedira.com/document/extract', { method: 'POST', body: formData })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || `HTTP ${res.status}`)
      }
      const data = await res.json()
      if (!data.success) throw new Error('Extraction failed')
      setDocState({ fileId: data.file_id, collectionName: data.collection_name, meta: data.data, filename: data.filename || file.name })
      setUploadStatus('ready')
      setMessages([])
    } catch (e) {
      console.error('Upload error:', e)
      setUploadStatus('error')
      setTimeout(() => setUploadStatus('idle'), 3000)
    }
  }, [])

  const handleQuery = useCallback(async (queryText) => {
    if (!docState.fileId || isLoading) return
    setIsLoading(true)
    addMessage('user', queryText)
    try {
      const res = await fetch('https://builder-service.schedira.com/document/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        user_query: queryText,
        file_id: docState.fileId,
        collection_name: docState.collectionName,
        team_id: '128e286a-c9b1-47fd-81d3-7f97a05677fb'
      }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      addMessage('assistant', extractAnswer(data), data)
    } catch (e) {
      console.error('Query error:', e)
      addMessage('assistant', 'Something went wrong. Please try again.', null)
    } finally {
      setIsLoading(false)
    }
  }, [docState, isLoading])

  return (
    <div className="app-layout">
      <Sidebar docState={docState} uploadStatus={uploadStatus} onUpload={handleUpload} />
      <ChatArea messages={messages} isLoading={isLoading} docState={docState} onQuery={handleQuery} uploadStatus={uploadStatus} />
    </div>
  )
}

// ─── Answer extraction ────────────────────────────────────────────────────────

function extractAnswer(data) {
  if (!data) return 'No response received.'

  if (data.answer && typeof data.answer === 'object') {
    if (data.answer.llm_result) {
      const llm = data.answer.llm_result
      const text = typeof llm === 'string' ? llm : llm.explanation || JSON.stringify(llm)
      return formatContent(text)
    }

    const files = data.answer.files
    if (files && files.length > 0) {
      const lines = []
      files.forEach(file => {
        if (file.pages && file.pages.length > 0) {
          file.pages.forEach(page => {
            if (page.matched_lines) {
              page.matched_lines.forEach(line => {
                if (line.content && line.content.trim()) {
                  lines.push(line.content.trim())
                }
              })
            }
          })
        }
      })
      if (lines.length > 0) return formatContent(lines.join('\n\n'))
    }

    if (data.answer.explanation) {
      const expl = data.answer.explanation
      // If it already looks like HTML, don't reformat
      return expl.trimStart().startsWith('<') ? expl : formatContent(expl)
    }
  }

  if (typeof data.answer === 'string') return formatContent(data.answer)
  return `<pre>${JSON.stringify(data, null, 2)}</pre>`
}

// ─── Content formatter ────────────────────────────────────────────────────────

function formatContent(text) {
  if (!text || typeof text !== 'string') return String(text || '')

  const lines = text.split('\n')
  let html = ''
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()

    // [TABLE] block
    if (line === '[TABLE]') {
      i++
      const tableLines = []
      while (i < lines.length && lines[i].trim() !== '[/TABLE]') {
        tableLines.push(lines[i])
        i++
      }
      i++ // [/TABLE] line skip karo
      if (tableLines.length > 0) html += parseFixedTableToHTML(tableLines)
      continue
    }

    if (line === '') { i++; continue }

    // Generic table detect
    const tableResult = detectTableByStructure(lines, i)
    if (tableResult) {
      html += tableResult.html
      i = tableResult.nextIdx
      continue
    }

    // Numbered heading
    if (/^\d+\./.test(line)) {
      html += `<h3 style="margin:14px 0 6px;font-size:14px;font-weight:700;color:var(--text-primary,#fff)">${escapeHtml(line)}</h3>`
      i++
      continue
    }

    // Normal text
    html += `<p style="margin:4px 0;line-height:1.6">${escapeHtml(line)}</p>`
    i++
  }

  return html
}

function detectTableByStructure(lines, startIdx) {
  const MIN_ROWS = 2
  const MIN_COLS = 2

  const headerLine = lines[startIdx]?.trim()
  if (!headerLine) return null

  const isTabSeparated = headerLine.includes('\t')
  const splitter = isTabSeparated
    ? (line) => line.trim().split('\t').filter(Boolean)
    : (line) => line.trim().split(/\s{2,}/).filter(Boolean)

  const headerCols = splitter(headerLine)
  if (headerCols.length < MIN_COLS) return null

  const rows = []
  let i = startIdx + 1

  while (i < lines.length) {
    const line = lines[i]?.trim()
    if (!line) break
    const cols = splitter(line)
    if (Math.abs(cols.length - headerCols.length) <= 1 && cols.length >= MIN_COLS) {
      rows.push(cols)
    } else {
      break
    }
    i++
  }

  if (rows.length < MIN_ROWS - 1) return null

  return { html: buildTableHTML(headerCols, rows), nextIdx: i }
}

function buildTableHTML(headers, rows) {
  return `
    <div style="overflow-x:auto;margin:10px 0">
      <table style="width:100%;border-collapse:collapse;font-size:13px;border-radius:8px;overflow:hidden">
        <thead>
          <tr style="background:rgba(108,99,255,0.8);color:white">
            ${headers.map(h => `<th style="padding:10px 14px;text-align:left;font-weight:600;white-space:nowrap">${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows.map((row, idx) => `
            <tr style="${idx % 2 === 0 ? 'background:rgba(255,255,255,0.03)' : ''}">
              ${row.map(cell => `<td style="padding:8px 14px;border-bottom:1px solid rgba(255,255,255,0.07)">${escapeHtml(cell)}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `
}

function parseFixedTableToHTML(tableLines) {
  if (tableLines.length === 0) return ''

  const isTab = tableLines[0].includes('\t')
  const split = (line) => isTab
    ? line.split('\t').map(c => c.trim())
    : line.trim().split(/\s{2,}/).filter(Boolean)

  const headers = split(tableLines[0]).filter(Boolean)
  if (headers.length === 0) return ''

  let html = `
    <div style="overflow-x:auto;margin:10px 0">
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead>
          <tr style="background:rgba(108,99,255,0.8);color:white">
            ${headers.map(h => `<th style="padding:10px 14px;text-align:left;white-space:nowrap">${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
  `

  for (let j = 1; j < tableLines.length; j++) {
    const line = tableLines[j]
    if (!line?.trim()) continue
    const cells = split(line)
    if (!cells.length) continue
    // kam cells hain toh empty se fill karo
    while (cells.length < headers.length) cells.push('')
    const bg = j % 2 === 0 ? 'background:rgba(255,255,255,0.03)' : ''
    html += `<tr style="${bg}">${cells.map(c => `<td style="padding:8px 14px;border-bottom:1px solid rgba(255,255,255,0.07)">${escapeHtml(c)}</td>`).join('')}</tr>`
  }

  html += `</tbody></table></div>`
  return html
}

function escapeHtml(s) {
  if (!s) return ''
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}