import { useState, useRef } from 'react'
import { Upload, ScanLine, Loader2, CheckCircle } from 'lucide-react'
import Tesseract from 'tesseract.js'
import { useStore, formatMoney } from '../store'
import { Card, Button, Input, Select } from '../components/ui'

function parseAmount(text: string): number | null {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
  // 1. labeled totals (Thai + English)
  const labelRe = /(total|amount|grand\s*total|net|sum|รวม|ยอดรวม|ยอดสุทธิ|รวมทั้งสิ้น|จำนวนเงิน|ราคา)/i
  const numRe = /\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?/g
  for (const line of lines) {
    if (labelRe.test(line)) {
      const nums = line.match(numRe)
      if (nums && nums.length) {
        const vals = nums.map((n) => parseFloat(n.replace(/,/g, ''))).filter((n) => !isNaN(n) && n > 0)
        if (vals.length) return Math.max(...vals)
      }
    }
  }
  // 2. decimal numbers (most likely money)
  const decimals = [...text.matchAll(/\d{1,3}(?:,\d{3})*\.\d{2}/g)].map((m) => parseFloat(m[0].replace(/,/g, '')))
  if (decimals.length) return Math.max(...decimals)
  // 3. any numbers >= 2 digits, pick largest
  const all = [...text.matchAll(/\d[\d,]*/g)].map((m) => parseFloat(m[0].replace(/,/g, ''))).filter((n) => !isNaN(n) && n >= 10)
  if (all.length) return Math.max(...all)
  // 4. fallback: largest number
  const any = [...text.matchAll(/\d[\d,.]*\d|\d/g)].map((m) => parseFloat(m[0].replace(/,/g, ''))).filter((n) => !isNaN(n))
  return any.length ? Math.max(...any) : null
}

export default function ScanBill() {
  const categories = useStore((s) => s.categories)
  const settings = useStore((s) => s.settings)
  const addTransaction = useStore((s) => s.addTransaction)
  const fmt = (n: number) => formatMoney(n, settings.currency)

  const [image, setImage] = useState<string | null>(null)
  const [ocrText, setOcrText] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [categoryId, setCategoryId] = useState(settings.scannedDefaultCategory)
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      setImage(e.target?.result as string)
      setOcrText('')
      setAmount('')
      setNote('')
      setSaved(false)
    }
    reader.readAsDataURL(file)
  }

  const runOcr = async () => {
    if (!image) return
    setLoading(true)
    setProgress(0)
    try {
      const res = await Tesseract.recognize(image, 'tha+eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') setProgress(Math.round(m.progress * 100))
        },
      })
      const text = res.data.text
      setOcrText(text)
      const amt = parseAmount(text)
      if (amt) setAmount(String(amt))
      // note: first non-empty line that isn't purely numeric
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
      const noteLine = lines.find((l) => !/^\d[\d\s,.]*$/.test(l))
      if (noteLine) setNote(noteLine.slice(0, 60))
    } catch (e: any) {
      alert('OCR ล้มเหลว: ' + (e?.message || e))
    } finally {
      setLoading(false)
    }
  }

  const save = () => {
    const amt = parseFloat(amount)
    if (!amt || amt <= 0) return alert('กรุณาใส่จำนวนเงิน')
    addTransaction({
      type: 'expense',
      amount: amt,
      categoryId: categoryId || settings.scannedDefaultCategory,
      note: note || 'สแกนบิล',
      date,
      scanned: true,
      receiptImage: image || undefined,
    })
    setSaved(true)
  }

  const expenseCats = categories.filter((c) => c.type === 'expense')

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">สแกนบิลค่าใช้จ่าย</h1>
      <p className="text-sm text-slate-500">อัปโหลดรูปบิล/ใบเสร็จ ระบบจะ OCR ดึงข้อมูลให้ตรวจสอบก่อนบันทึก</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="font-semibold text-slate-800 mb-3">1. อัปโหลดรูป</h2>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50/30 transition"
          >
            {image ? (
              <img src={image} alt="bill" className="max-h-64 mx-auto rounded-lg" />
            ) : (
              <div className="py-8">
                <Upload className="mx-auto text-slate-400 mb-2" size={32} />
                <div className="text-sm text-slate-500">คลิกเพื่อเลือกรูปบิล</div>
              </div>
            )}
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={runOcr} disabled={!image || loading}>
              {loading ? <><Loader2 className="animate-spin" size={16} /> กำลังสแกน {progress}%</> : <><ScanLine size={16} /> สแกนด้วย OCR</>}
            </Button>
            {image && <Button variant="secondary" onClick={() => { setImage(null); setOcrText(''); setAmount('') }}>ล้าง</Button>}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="font-semibold text-slate-800 mb-3">2. ตรวจสอบและบันทึก</h2>
          <div className="space-y-3">
            <Input label="จำนวนเงิน (บาท)" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            <Select
              label="หมวดหมู่"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              options={expenseCats.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` }))}
            />
            <Input label="รายละเอียด" value={note} onChange={(e) => setNote(e.target.value)} placeholder="เช่น ค่าอาหาร" />
            <Input label="วันที่" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Button onClick={save} disabled={!amount} className="w-full">
              <CheckCircle size={16} /> บันทึกเป็นรายจ่าย
            </Button>
            {saved && <div className="text-sm text-emerald-600 text-center">บันทึกแล้ว ✓ จำนวน {fmt(parseFloat(amount))}</div>}
          </div>
        </Card>
      </div>

      {ocrText && (
        <Card className="p-4">
          <h2 className="font-semibold text-slate-800 mb-2">ข้อความที่ OCR ได้</h2>
          <pre className="text-xs text-slate-600 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg max-h-60 overflow-auto">{ocrText}</pre>
        </Card>
      )}
    </div>
  )
}
