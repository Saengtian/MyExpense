import { query } from './db.js'

const columns = 'id, type, amount, category_id, note, date, created_at, scanned, member_id, shared'

const toTransaction = (row) => ({
  id: row.id,
  type: row.type,
  amount: Number(row.amount),
  categoryId: row.category_id,
  note: row.note,
  date: row.date,
  createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  scanned: row.scanned,
  memberId: row.member_id ?? undefined,
  shared: row.shared,
})

export async function listTransactions(limit = 500) {
  const { rows } = await query(
    `select ${columns} from transactions order by created_at desc, id desc limit $1`,
    [limit]
  )
  return rows.map(toTransaction)
}

export async function insertTransaction(t) {
  const { rows } = await query(
    `insert into transactions (id, type, amount, category_id, note, date, created_at, scanned, member_id, shared)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     returning ${columns}`,
    [
      t.id,
      t.type,
      t.amount,
      t.categoryId,
      t.note ?? '',
      t.date,
      t.createdAt,
      t.scanned ?? false,
      t.memberId ?? null,
      t.shared ?? false,
    ]
  )
  return toTransaction(rows[0])
}
