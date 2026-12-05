import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, TrendingDown, Wallet, PiggyBank, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useStore, formatMoney, monthKey } from '../store'
import { Card, Button } from '../components/ui'

export default function Dashboard() {
  const navigate = useNavigate()
  const transactions = useStore((s) => s.transactions)
  const budgets = useStore((s) => s.budgets)
  const categories = useStore((s) => s.categories)
  const settings = useStore((s) => s.settings)

  const [now] = useState(() => new Date())
  const mk = useMemo(() => monthKey(now), [now])

  const { income, expense, balance } = useMemo(() => {
    let income = 0, expense = 0
    transactions.forEach((t) => {
      if (t.date.startsWith(mk)) {
        if (t.type === 'income') income += t.amount
        else expense += t.amount
      }
    })
    return { income, expense, balance: income - expense }
  }, [transactions, mk])

  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {}
    transactions.forEach((t) => {
      if (t.type === 'expense' && t.date.startsWith(mk)) {
        map[t.categoryId] = (map[t.categoryId] || 0) + t.amount
      }
    })
    return Object.entries(map).map(([id, value]) => {
      const c = categories.find((x) => x.id === id)
      return { name: c?.name || id, value, color: c?.color || '#64748b' }
    })
  }, [transactions, categories, mk])

  const recent = transactions.slice(0, 6)

  // budget progress
  const budgetProgress = useMemo(() => {
    return budgets
      .filter((b) => b.month === mk)
      .map((b) => {
        const cat = categories.find((c) => c.id === b.categoryId)
        const spent = transactions
          .filter((t) => t.type === 'expense' && t.categoryId === b.categoryId && t.date.startsWith(mk))
          .reduce((a, t) => a + t.amount, 0)
        return { ...b, cat, spent, pct: b.limit > 0 ? Math.min(100, (spent / b.limit) * 100) : 0 }
      })
  }, [budgets, transactions, categories, mk])

  const fmt = (n: number) => formatMoney(n, settings.currency)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">แดชบอร์ด</h1>
          <p className="text-sm text-slate-500">สรุปเดือน {mk}</p>
        </div>
        <Button onClick={() => navigate('/transactions')}><Plus size={16} /> เพิ่มรายการ</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">รายรับ</span>
            <TrendingUp className="text-emerald-500" size={20} />
          </div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{fmt(income)}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">รายจ่าย</span>
            <TrendingDown className="text-red-500" size={20} />
          </div>
          <div className="text-2xl font-bold text-red-600 mt-2">{fmt(expense)}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">คงเหลือ</span>
            <Wallet className="text-blue-500" size={20} />
          </div>
          <div className={`text-2xl font-bold mt-2 ${balance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>{fmt(balance)}</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500">จำนวนรายการ</span>
            <PiggyBank className="text-purple-500" size={20} />
          </div>
          <div className="text-2xl font-bold text-slate-800 mt-2">
            {transactions.filter((t) => t.date.startsWith(mk)).length}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="font-semibold text-slate-800 mb-3">รายจ่ายตามหมวด (เดือนนี้)</h2>
          {expenseByCategory.length === 0 ? (
            <div className="text-sm text-slate-400 py-12 text-center">ยังไม่มีข้อมูล</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={expenseByCategory} dataKey="value" nameKey="name" outerRadius={90} label={(e) => e.name}>
                  {expenseByCategory.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v: any) => fmt(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="font-semibold text-slate-800 mb-3">ความคืบหน้างบประมาณ</h2>
          {budgetProgress.length === 0 ? (
            <div className="text-sm text-slate-400 py-12 text-center">ยังไม่ได้ตั้งงบประมาณ — ไปที่หน้างบประมาณ</div>
          ) : (
            <div className="space-y-3">
              {budgetProgress.map((b) => (
                <div key={b.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{b.cat?.icon} {b.cat?.name}</span>
                    <span className="text-slate-500">{fmt(b.spent)} / {fmt(b.limit)}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${b.pct >= 100 ? 'bg-red-500' : b.pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-800">รายการล่าสุด</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/transactions')}>ดูทั้งหมด</Button>
        </div>
        {recent.length === 0 ? (
          <div className="text-sm text-slate-400 py-8 text-center">ยังไม่มีรายการ</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recent.map((t) => {
              const c = categories.find((x) => x.id === t.categoryId)
              return (
                <div key={t.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl">{c?.icon || '📦'}</span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-800 truncate">{t.note || c?.name}</div>
                      <div className="text-xs text-slate-500">{c?.name} • {t.date}</div>
                    </div>
                  </div>
                  <div className={`font-semibold ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{fmt(t.amount)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
