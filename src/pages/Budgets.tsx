import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useStore, formatMoney, monthKey } from '../store'
import { Card, Button, Input, Select, Modal, Badge } from '../components/ui'

export default function Budgets() {
  const budgets = useStore((s) => s.budgets)
  const categories = useStore((s) => s.categories)
  const transactions = useStore((s) => s.transactions)
  const members = useStore((s) => s.members)
  const activeMemberId = useStore((s) => s.activeMemberId)
  const activeMember = members.find((m) => m.id === activeMemberId)
  const isAdmin = !!activeMember?.isAdmin
  const settings = useStore((s) => s.settings)
  const addBudget = useStore((s) => s.addBudget)
  const deleteBudget = useStore((s) => s.deleteBudget)
  const updateBudget = useStore((s) => s.updateBudget)

  const [month, setMonth] = useState(() => monthKey())
  const [modalOpen, setModalOpen] = useState(false)
  const [categoryId, setCategoryId] = useState('')
  const [limit, setLimit] = useState('')
  const [scope, setScope] = useState<'personal' | 'shared'>('shared')
  const [memberId, setMemberId] = useState<string>('')

  const fmt = (n: number) => formatMoney(n, settings.currency)
  const expenseCats = categories.filter((c) => c.type === 'expense')

  const monthBudgets = budgets.filter((b) => b.month === month).map((b) => ({ ...b, scope: b.scope ?? 'shared' }))

  const spentFor = (b: { categoryId: string; scope: 'personal' | 'shared'; memberId?: string }) =>
    transactions
      .filter((t) => {
        if (t.type !== 'expense' || t.categoryId !== b.categoryId || !t.date.startsWith(month)) return false
        if (b.scope === 'shared') return !!t.shared
        return !t.shared && t.memberId === b.memberId
      })
      .reduce((a, t) => a + t.amount, 0)

  const submit = () => {
    if (scope === 'shared' && !isAdmin) return alert('เฉพาะ Admin จัดการงบส่วนกลางได้')
    const amt = parseFloat(limit)
    if (!amt || amt <= 0) return alert('กรุณาใส่จำนวน')
    const cid = categoryId || expenseCats[0]?.id
    const mid = scope === 'personal' ? (memberId || members[0]?.id) : undefined
    const existing = budgets.find(
      (b) => b.categoryId === cid && b.month === month && (b.scope ?? 'shared') === scope && (b.memberId || '') === (mid || '')
    )
    if (existing) updateBudget(existing.id, { limit: amt })
    else addBudget({ categoryId: cid, month, limit: amt, scope, memberId: mid })
    setModalOpen(false)
    setLimit('')
  }

  const openModal = () => {
    setCategoryId(expenseCats[0]?.id || '')
    setLimit('')
    setScope(isAdmin ? 'shared' : 'personal')
    setMemberId(activeMemberId || members[0]?.id || '')
    setModalOpen(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-800">งบประมาณรายเดือน</h1>
        <div className="flex gap-2 items-center">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          <Button onClick={openModal}><Plus size={16} /> เพิ่มงบ</Button>
        </div>
      </div>

      {monthBudgets.length === 0 ? (
        <Card className="p-8 text-center text-slate-400">ยังไม่มีงบประมาณสำหรับเดือน {month}</Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {monthBudgets.map((b) => {
            const cat = categories.find((c) => c.id === b.categoryId)
            const spent = spentFor(b)
            const pct = b.limit > 0 ? Math.min(100, (spent / b.limit) * 100) : 0
            const over = spent > b.limit
            const member = members.find((m) => m.id === b.memberId)
            return (
              <Card key={b.id} className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xl">{cat?.icon}</span>
                    <span className="font-semibold text-slate-800">{cat?.name}</span>
                    {(b.scope ?? 'shared') === 'shared' ? (
                      <Badge color="#64748b">ส่วนกลาง</Badge>
                    ) : (
                      <Badge color={member?.color || '#94a3b8'}>{member?.name || 'ส่วนตัว'}</Badge>
                    )}
                  </div>
                  {((b.scope ?? 'shared') === 'shared' ? isAdmin : (b.memberId === activeMemberId || isAdmin)) && (
            <button onClick={() => { if (confirm('ลบ?')) deleteBudget(b.id) }} className="text-slate-400 hover:text-red-600">
              <Trash2 size={16} />
            </button>
          )}
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-slate-500">ใช้ไป {fmt(spent)}</span>
                  <span className="font-medium">งบ {fmt(b.limit)}</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${over ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className={`text-xs mt-2 ${over ? 'text-red-600 font-medium' : 'text-slate-500'}`}>
                  {over ? `เกินงบ ${fmt(spent - b.limit)}` : `เหลือ ${fmt(b.limit - spent)} (${(100 - pct).toFixed(0)}%)`}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="เพิ่มงบประมาณ">
        <div className="space-y-3">
          <Select
            label="ขอบเขต"
            value={scope}
            onChange={(e) => setScope(e.target.value as 'personal' | 'shared')}
            options={
              isAdmin
                ? [
                    { value: 'shared', label: 'ส่วนกลาง (ครอบครัว)' },
                    { value: 'personal', label: 'ส่วนตัว (สมาชิก)' },
                  ]
                : [{ value: 'personal', label: 'ส่วนตัว (สมาชิก)' }]
            }
          />
          {scope === 'personal' && (
            <Select
              label="สมาชิก"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              options={members.map((m) => ({ value: m.id, label: m.name }))}
            />
          )}
          <Select
            label="หมวดหมู่"
            value={categoryId || expenseCats[0]?.id || ''}
            onChange={(e) => setCategoryId(e.target.value)}
            options={expenseCats.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` }))}
          />
          <Input label="วงเงิน (บาท)" type="number" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="0" />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>ยกเลิก</Button>
            <Button onClick={submit}>บันทึก</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
