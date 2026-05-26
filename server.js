import express from 'express'
import cors from 'cors'
import multer from 'multer'
import fetch from 'node-fetch'
import FormData from 'form-data'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } })

const EXTRACT_API = 'https://builder-service.schedira.com/document/extract'
const QUERY_API   = 'https://builder-service.schedira.com/document/query'
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

// Serve built React app
app.use(express.static(path.join(__dirname, 'dist')))

// Proxy: PDF upload → extract API
app.post('/api/extract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' })

    const form = new FormData()
    const TEAM_ID = process.env.TEAM_ID || '128e286a-c9b1-47fd-81d3-7f97a05677fb'

    form.append('file', req.file.buffer, {
      filename: req.file.originalname || 'upload.pdf',  // ← added
      contentType: req.file.mimetype,
    })
    form.append('team_id', TEAM_ID)

    const response = await fetch(EXTRACT_API, { method: 'POST', body: form, headers: form.getHeaders() })
    const data = await response.json()
    console.log("Extraction data", data)
    res.status(response.status).json(data)
  } catch (err) {
    console.error('Extract proxy error:', err)
    res.status(500).json({ error: 'Proxy error', message: err.message })
  }
})

// Proxy: Query API
app.post('/api/query', async (req, res) => {
  try {
    const TEAM_ID = process.env.TEAM_ID || '128e286a-c9b1-47fd-81d3-7f97a05677fb'

    const payload = {
      question: req.body.user_query ?? req.body.question,  // accept either key
      team_id: req.body.team_id || TEAM_ID,                // fallback to env
      file_id: req.body.file_id,
      collection_name: req.body.collection_name,
    }

    console.log("🔍 QUERY PAYLOAD:", JSON.stringify(payload, null, 2))

    const response = await fetch(QUERY_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await response.json()
    console.log("query data", data)
    res.status(response.status).json(data)
  } catch (err) {
    console.error('Query proxy error:', err)
    res.status(500).json({ error: 'Proxy error', message: err.message })
  }
})

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'))
})

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
