import { useState, useMemo } from 'react'
import { Plus, Trash2, Pencil, Search } from 'lucide-react'
import { useStore, formatMoney } from '../store'
import { sendLineNotification, buildExpenseMessage } from '../services/line'
import { Card, Button, Input, Select, Modal, Badge } from '../components/ui'

export default function Transactions() {
  const transactions = useStore((s) => s.transactions)
  const categories = useStore((s) => s.categories)
  const settings = useStore((s) => s.settings)
  const members = useStore((s) => s.members)
  const activeMemberId = useStore((s) => s.activeMemberId)
  const activeMember = members.find((m) => m.id === activeMemberId)
  const isAdmin = !!activeMember?.isAdmin
  const addTransaction = useStore((s) => s.addTransaction)
  const updateTransaction = useStore((s) => s.updateTransaction)
  const deleteTransaction = useStore((s) => s.deleteTransaction)
  const transactionsStatus = useStore((s) => s.transactionsStatus)
  const transactionsError = useStore((s) => s.transactionsError)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [type, setType] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [shared, setShared] = useState(false)

  const [filterType, setFilterType] = useState('all')
  const [filterCat, setFilterCat] = useState('all')
  const [filterMember, setFilterMember] = useState('all')
  const [search, setSearch] = useState('')

  const fmt = (n: number) => formatMoney(n, settings.currency)

  const catsForType = categories.filter((c) => c.type === type)

  const openNew = (t: 'income' | 'expense' = 'expense') => {
    setEditing(null)
    setType(t)
    setAmount('')
    setCategoryId('')
    setNote('')
    setDate(new Date().toISOString().slice(0, 10))
    setShared(false)
    setModalOpen(true)
  }

  const openEdit = (tx: any) => {
    setEditing(tx.id)
    setType(tx.type)
    setAmount(String(tx.amount))
    setCategoryId(tx.categoryId)
    setNote(tx.note)
    setDate(tx.date)
    setShared(!!tx.shared)
    setModalOpen(true)
  }

  const submit = async () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return alert('กรุณาใส่จำนวนเงิน')
    const cid = categoryId || (catsForType[0]?.id ?? '')
    if (editing) {
      updateTransaction(editing, { type, amount: amt, categoryId: cid, note, date, shared })
    } else {
      addTransaction({ type, amount: amt, categoryId: cid, note, date, shared })
      // LINE notify
      if (type === 'expense' && settings.notifyOnExpense && amt >= settings.notifyThreshold) {
        const c = categories.find((x) => x.id === cid)
        sendLineNotification(buildExpenseMessage(amt, c?.name || '', note, settings.currency)).then((r) => {
          if (!r.ok) console.warn('LINE:', r.message)
        })
      }
    }
    setModalOpen(false)
  }

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (filterType !== 'all' && t.type !== filterType) return false
      if (filterCat !== 'all' && t.categoryId !== filterCat) return false
      if (filterMember !== 'all' && t.memberId !== filterMember) return false
      if (search && !(t.note || '').toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [transactions, filterType, filterCat, filterMember, search])

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-800">รายการรายรับรายจ่าย</h1>
        <div className="flex gap-2">
          <Button onClick={() => openNew('income')} variant="secondary"><Plus size={16} /> รายรับ</Button>
          <Button onClick={() => openNew('expense')}><Plus size={16} /> รายจ่าย</Button>
        </div>
      </div>

      <Card className="p-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหารายละเอียด..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            options={[
              { value: 'all', label: 'ทุกประเภท' },
              { value: 'income', label: 'รายรับ' },
              { value: 'expense', label: 'รายจ่าย' },
            ]}
          />
          <Select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            options={[{ value: 'all', label: 'ทุกหมวด' }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <Select
            value={filterMember}
            onChange={(e) => setFilterMember(e.target.value)}
            options={[{ value: 'all', label: 'ทุกสมาชิก' }, ...members.map((m) => ({ value: m.id, label: m.name }))]}
          />
        </div>
      </Card>

      <Card className="overflow-hidden">
        {transactionsError && (
          <div className="px-4 py-3 text-sm text-red-600 bg-red-50 border-b border-red-100">{transactionsError}</div>
        )}
        {transactionsStatus === 'loading' && transactions.length === 0 ? (
          <div className="text-sm text-slate-400 py-12 text-center">กำลังโหลดรายการ...</div>
        ) : filtered.length === 0 ? (
          <div className="text-sm text-slate-400 py-12 text-center">ไม่พบรายการ</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((t) => {
              const c = categories.find((x) => x.id === t.categoryId)
              return (
                <div key={t.id} className="flex items-center gap-3 p-4 hover:bg-slate-50">
                  <span className="text-xl">{c?.icon || '📦'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800 truncate">{t.note || c?.name}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <Badge color={c?.color}>{c?.name}</Badge>
                      <span>{t.date}</span>
                      {t.shared ? <Badge color="#64748b">ส่วนกลาง</Badge> : (t.memberId && <Badge color={members.find((m) => m.id === t.memberId)?.color || '#94a3b8'}>{members.find((m) => m.id === t.memberId)?.name || '?'}</Badge>)}
                      {t.scanned && <span className="text-blue-500">📷 scanned</span>}
                    </div>
                  </div>
                  <div className={`font-semibold whitespace-nowrap ${t.type === 'income' ? 'text-emerald-600' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{fmt(t.amount)}
                  </div>
                  <div className="flex gap-1">
                    {(() => {
                      const canEdit = t.shared ? isAdmin : (t.memberId === activeMemberId || isAdmin)
                      return canEdit ? (
                        <>
                          <button onClick={() => openEdit(t)} className="p-1.5 text-slate-400 hover:text-blue-600"><Pencil size={16} /></button>
                          <button onClick={() => { if (confirm('ลบรายการนี้?')) deleteTransaction(t.id) }} className="p-1.5 text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>
                        </>
                      ) : null
                    })()}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'แก้ไขรายการ' : 'เพิ่มรายการ'}>
        <div className="space-y-3">
          <div className="flex gap-2">
            <button
              onClick={() => setType('expense')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium ${type === 'expense' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'}`}
            >รายจ่าย</button>
            <button
              onClick={() => setType('income')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium ${type === 'income' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}
            >รายรับ</button>
          </div>
          <Input label="จำนวนเงิน" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
          <Select
            label="หมวดหมู่"
            value={categoryId || catsForType[0]?.id || ''}
            onChange={(e) => setCategoryId(e.target.value)}
            options={catsForType.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` }))}
          />
          <Input label="รายละเอียด" value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ค่าอาหารกลางวัน" />
          <Input label="วันที่" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
            บันทึกเป็นรายจ่าย/รายรับส่วนกลาง (ครอบครัว)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>ยกเลิก</Button>
            <Button onClick={submit}>{editing ? 'บันทึก' : 'เพิ่ม'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
