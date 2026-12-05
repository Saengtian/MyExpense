import { useMemo, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts'
import { useStore, formatMoney } from '../store'
import { Card } from '../components/ui'

export default function Reports() {
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const settings = useStore((s) => s.settings)
  const fmt = (n: number) => formatMoney(n, settings.currency)

  // monthly trend last 6 months
  const [now] = useState(() => new Date())
  const monthly = useMemo(() => {
    const months: string[] = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    }
    return months.map((m) => {
      let income = 0, expense = 0
      transactions.forEach((t) => {
        if (t.date.startsWith(m)) {
          if (t.type === 'income') income += t.amount
          else expense += t.amount
        }
      })
      return { month: m.slice(5), income, expense, net: income - expense }
    })
  }, [transactions, now])

  // category breakdown all-time expense
  const catBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    transactions.forEach((t) => {
      if (t.type === 'expense') map[t.categoryId] = (map[t.categoryId] || 0) + t.amount
    })
    return Object.entries(map)
      .map(([id, value]) => {
        const c = categories.find((x) => x.id === id)
        return { name: c?.name || id, value, color: c?.color || '#64748b' }
      })
      .sort((a, b) => b.value - a.value)
  }, [transactions, categories])

  // top categories
  const totalExpense = catBreakdown.reduce((a, b) => a + b.value, 0)
  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0)

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">รายงานและการวิเคราะห์</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="text-sm text-slate-500">รายรับทั้งหมด</div>
          <div className="text-xl font-bold text-emerald-600 mt-1">{fmt(totalIncome)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-500">รายจ่ายทั้งหมด</div>
          <div className="text-xl font-bold text-red-600 mt-1">{fmt(totalExpense)}</div>
        </Card>
        <Card className="p-4">
          <div className="text-sm text-slate-500">คงเหลือสะสม</div>
          <div className={`text-xl font-bold mt-1 ${totalIncome - totalExpense >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
            {fmt(totalIncome - totalExpense)}
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="font-semibold text-slate-800 mb-3">แนวโน้มรายรับ/รายจ่าย 6 เดือนล่าสุด</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(v) => (v / 1000).toFixed(0) + 'k'} />
            <Tooltip formatter={(v: any) => fmt(Number(v))} />
            <Legend />
            <Bar dataKey="income" name="รายรับ" fill="#10b981" />
            <Bar dataKey="expense" name="รายจ่าย" fill="#ef4444" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-4">
        <h2 className="font-semibold text-slate-800 mb-3">กำไร/ขาดทุนสุทธิรายเดือน</h2>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={monthly}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(v) => (v / 1000).toFixed(0) + 'k'} />
            <Tooltip formatter={(v: any) => fmt(Number(v))} />
            <Line type="monotone" dataKey="net" name="สุทธิ" stroke="#2563eb" strokeWidth={2} dot />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-4">
        <h2 className="font-semibold text-slate-800 mb-3">รายจ่ายตามหมวด (ทั้งหมด)</h2>
        {catBreakdown.length === 0 ? (
          <div className="text-sm text-slate-400 py-8 text-center">ยังไม่มีข้อมูล</div>
        ) : (
          <div className="space-y-2">
            {catBreakdown.map((c) => {
              const pct = totalExpense > 0 ? (c.value / totalExpense) * 100 : 0
              return (
                <div key={c.name}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-700">{c.name}</span>
                    <span className="text-slate-500">{fmt(c.value)} ({pct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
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
