import type { Transaction } from '../types'

// Transactions live in Prisma Postgres; these calls go through the Express API in server/.
const parseTransaction = (raw: any): Transaction => ({
  id: String(raw.id),
  type: raw.type === 'income' ? 'income' : 'expense',
  amount: Number(raw.amount),
  categoryId: String(raw.categoryId ?? ''),
  note: String(raw.note ?? ''),
  date: String(raw.date ?? ''),
  createdAt: String(raw.createdAt ?? new Date().toISOString()),
  scanned: raw.scanned === true,
  memberId: raw.memberId ?? undefined,
  shared: raw.shared === true,
})

export async function fetchTransactions(signal?: AbortSignal): Promise<Transaction[]> {
  const res = await fetch('/api/transactions', { signal })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.ok) {
    throw new Error(body?.message || `โหลดรายการไม่สำเร็จ (${res.status})`)
  }
  const rows: unknown[] = Array.isArray(body.transactions) ? body.transactions : []
  return rows.map(parseTransaction)
}

export async function createTransaction(tx: Transaction): Promise<Transaction> {
  const res = await fetch('/api/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(tx),
  })
  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.ok) {
    throw new Error(body?.message || `บันทึกรายการไม่สำเร็จ (${res.status})`)
  }
  return parseTransaction(body.transaction)
}
