import { useState } from 'react'
import { Save, Send, Trash2, Bell } from 'lucide-react'
import { useStore } from '../store'
import { sendLineNotification } from '../services/line'
import { Card, Button, Input, Select } from '../components/ui'
import { Toast } from '../components/ui'

export default function Settings() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const resetAll = useStore((s) => s.resetAll)
  const categories = useStore((s) => s.categories)

  const [draft, setDraft] = useState({ ...settings })
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null)
  const [testing, setTesting] = useState(false)

  const save = () => {
    updateSettings(draft)
    setToast({ msg: 'บันทึกการตั้งค่าแล้ว', type: 'success' })
  }

  const testLine = async () => {
    // temporarily apply draft to store for test
    updateSettings(draft)
    setTesting(true)
    const r = await sendLineNotification('✅ ทดสอบการแจ้งเตือนจาก Family Budget App')
    setTesting(false)
    setToast({ msg: r.ok ? 'ส่งสำเร็จ' : r.message, type: r.ok ? 'success' : 'error' })
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-800">ตั้งค่า</h1>

      <Card className="p-4 space-y-3">
        <h2 className="font-semibold text-slate-800">โปรไฟล์</h2>
        <Input label="ชื่อผู้ใช้/ครอบครัว" value={draft.userName} onChange={(e) => setDraft({ ...draft, userName: e.target.value })} />
        <Select
          label="สกุลเงิน"
          value={draft.currency}
          onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
          options={[
            { value: 'THB', label: 'บาท (THB)' },
            { value: 'USD', label: 'ดอลลาร์ (USD)' },
            { value: 'EUR', label: 'ยูโร (EUR)' },
            { value: 'JPY', label: 'เยน (JPY)' },
          ]}
        />
      </Card>

      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="text-green-600" size={20} />
          <h2 className="font-semibold text-slate-800">การแจ้งเตือน LINE</h2>
        </div>
        <p className="text-xs text-slate-500">
          ใช้ LINE Messaging API: สร้าง Channel ที่ developers.line.biz แล้วคัดลอก Channel access token และ User ID
          (หมายเหตุ: การเรียกจากเบราว์เซอร์อาจถูกบล็อกด้วย CORS — สำหรับ production ควรใช้ backend)
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.lineEnabled} onChange={(e) => setDraft({ ...draft, lineEnabled: e.target.checked })} />
          เปิดใช้งานการแจ้งเตือน LINE
        </label>
        <Input label="Channel Access Token" value={draft.lineChannelAccessToken} onChange={(e) => setDraft({ ...draft, lineChannelAccessToken: e.target.value })} placeholder="xxxx" />
        <Input label="User ID (to)" value={draft.lineUserId} onChange={(e) => setDraft({ ...draft, lineUserId: e.target.value })} placeholder="Uxxxx" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.notifyOnExpense} onChange={(e) => setDraft({ ...draft, notifyOnExpense: e.target.checked })} />
          แจ้งเตือนเมื่อมีรายจ่าย
        </label>
        <Input label="แจ้งเตือนเมื่อรายจ่าย ≥ (บาท)" type="number" value={draft.notifyThreshold} onChange={(e) => setDraft({ ...draft, notifyThreshold: Number(e.target.value) })} />
        <div className="flex gap-2">
          <Button onClick={save}><Save size={16} /> บันทึก</Button>
          <Button variant="secondary" onClick={testLine} disabled={testing || !draft.lineEnabled}>
            <Send size={16} /> {testing ? 'กำลังส่ง...' : 'ทดสอบส่ง'}
          </Button>
        </div>
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="font-semibold text-slate-800">หมวดหมู่ (อ่านอย่างเดียว)</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <span key={c.id} className="px-2 py-1 rounded-full text-xs text-white" style={{ background: c.color }}>
              {c.icon} {c.name}
            </span>
          ))}
        </div>
      </Card>

      <Card className="p-4 space-y-3 border-red-200">
        <h2 className="font-semibold text-red-600">โซนอันตราย</h2>
        <p className="text-xs text-slate-500">ลบข้อมูลทั้งหมด (รายการ, งบประมาณ) — ไม่สามารถกู้คืนได้</p>
        <Button variant="danger" onClick={() => { if (confirm('ลบข้อมูลทั้งหมด?')) { resetAll(); setToast({ msg: 'ลบข้อมูลแล้ว', type: 'info' }) } }}>
          <Trash2 size={16} /> รีเซ็ตข้อมูล
        </Button>
      </Card>

      {toast && <Toast message={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  )
}
