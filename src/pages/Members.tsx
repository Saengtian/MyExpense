import { useState } from 'react'
import { useStore } from '../store'
import { Card, Button, Input } from '../components/ui'

export default function Members() {
  const members = useStore((s) => s.members)
  const activeMemberId = useStore((s) => s.activeMemberId)
  const adminCount = members.filter((m) => m.isAdmin).length
  const addMember = useStore((s) => s.addMember)
  const removeMember = useStore((s) => s.removeMember)
  const setActiveMember = useStore((s) => s.setActiveMember)
  const setMemberAdmin = useStore((s) => s.setMemberAdmin)
  const [name, setName] = useState('')

  const handleAdd = () => {
    if (!name.trim()) return
    addMember(name)
    setName('')
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-800">สมาชิกครอบครัว</h1>
      <Card>
        <div className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ชื่อสมาชิกใหม่" onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
          <Button onClick={handleAdd}>เพิ่ม</Button>
        </div>
      </Card>
      <Card>
        <ul className="divide-y divide-slate-100">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold" style={{ background: m.color }}>
                  {m.name.charAt(0)}
                </span>
                <span className="font-medium text-slate-800">{m.name}</span>
                {m.isAdmin && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">Admin</span>}
                {activeMemberId === m.id && <span className="text-xs text-blue-600">(กำลังใช้งาน)</span>}
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setMemberAdmin(m.id, !m.isAdmin)} disabled={m.isAdmin && adminCount <= 1}>
                  {m.isAdmin ? 'ยกเลิก Admin' : 'ตั้งเป็น Admin'}
                </Button>
                {activeMemberId !== m.id && <Button variant="ghost" size="sm" onClick={() => setActiveMember(m.id)}>ใช้งาน</Button>}
                {members.length > 1 && !(m.isAdmin && adminCount <= 1) && (
                  <Button variant="danger" size="sm" onClick={() => removeMember(m.id)}>ลบ</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
        {members.length === 0 && <p className="text-slate-500 text-sm">ยังไม่มีสมาชิก</p>}
      </Card>
      <p className="text-xs text-slate-500">รายการที่บันทึกจะผูกกับสมาชิกที่กำลังใช้งานอยู่ สามารถกรองตามสมาชิกได้ในหน้ารายการ</p>
    </div>
  )
}
