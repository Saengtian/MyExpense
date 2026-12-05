import { useStore } from '../store'

export async function sendLineNotification(text: string): Promise<{ ok: boolean; message: string }> {
  const { settings } = useStore.getState()
  if (!settings.lineEnabled) {
    return { ok: false, message: 'LINE notification is disabled' }
  }
  if (!settings.lineChannelAccessToken || !settings.lineUserId) {
    return { ok: false, message: 'Missing LINE channel access token or user id' }
  }
  try {
    const res = await fetch('/api/line/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        accessToken: settings.lineChannelAccessToken,
        to: settings.lineUserId,
        text,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.ok) {
      return { ok: false, message: data.message || `HTTP ${res.status}` }
    }
    return { ok: true, message: 'Sent' }
  } catch (e: any) {
    return { ok: false, message: e?.message || 'Network error' }
  }
}

export function buildExpenseMessage(amount: number, category: string, note: string, currency: string) {
  return `💸 รายจ่ายใหม่\nจำนวน: ${amount.toLocaleString()} ${currency}\nหมวด: ${category}\nรายละเอียด: ${note || '-'}\nเวลา: ${new Date().toLocaleString('th-TH')}`
}
