import express from 'express'
import cors from 'cors'
import { insertTransaction, listTransactions } from './transactions.js'

// The web app has no bundler-time env loading for server code, so read .env here.
try {
  process.loadEnvFile()
} catch {
  // no .env file: rely on the real environment (see .env.example)
}

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors({ origin: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.post('/api/line/push', async (req, res) => {
  const { accessToken, to, text } = req.body || {}
  if (!accessToken || !to || !text) {
    return res.status(400).json({ ok: false, message: 'accessToken, to and text are required' })
  }
  try {
    const r = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ to, messages: [{ type: 'text', text }] }),
    })
    const body = await r.text()
    if (!r.ok) {
      return res.status(r.status).json({ ok: false, message: `LINE API ${r.status}: ${body.slice(0, 300)}` })
    }
    res.json({ ok: true, message: 'Sent' })
  } catch (e) {
    res.status(500).json({ ok: false, message: e?.message || 'proxy error' })
  }
})

app.get('/api/transactions', async (_req, res) => {
  try {
    const transactions = await listTransactions()
    res.json({ ok: true, transactions })
  } catch (e) {
    console.error('GET /api/transactions', e?.message || e)
    res.status(500).json({ ok: false, message: 'โหลดรายการไม่สำเร็จ' })
  }
})

app.post('/api/transactions', async (req, res) => {
  const body = req.body || {}
  const type = body.type === 'income' || body.type === 'expense' ? body.type : null
  const amount = Number(body.amount)
  const categoryId = typeof body.categoryId === 'string' ? body.categoryId.trim() : ''
  const date = typeof body.date === 'string' ? body.date : ''
  const note = typeof body.note === 'string' ? body.note : ''

  if (!type) return res.status(400).json({ ok: false, message: 'type must be income or expense' })
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ ok: false, message: 'amount must be greater than 0' })
  }
  if (!categoryId) return res.status(400).json({ ok: false, message: 'categoryId is required' })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ ok: false, message: 'date must be YYYY-MM-DD' })
  }

  try {
    const transaction = await insertTransaction({
      id: typeof body.id === 'string' && body.id ? body.id : crypto.randomUUID(),
      type,
      amount,
      categoryId,
      note,
      date,
      createdAt:
        typeof body.createdAt === 'string' && !Number.isNaN(Date.parse(body.createdAt))
          ? body.createdAt
          : new Date().toISOString(),
      scanned: body.scanned === true,
      memberId: typeof body.memberId === 'string' && body.memberId ? body.memberId : null,
      shared: body.shared === true,
    })
    res.status(201).json({ ok: true, transaction })
  } catch (e) {
    console.error('POST /api/transactions', e?.message || e)
    res.status(500).json({ ok: false, message: 'บันทึกรายการไม่สำเร็จ' })
  }
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`API listening on http://0.0.0.0:${PORT}`)
})
