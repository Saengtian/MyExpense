import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppState, Transaction, Budget, Category, Settings, Member } from './types'
import { createTransaction as saveTransaction, fetchTransactions } from './services/transactions'

const defaultCategories: Category[] = [
  { id: 'inc-salary', name: 'เงินเดือน', type: 'income', color: '#10b981', icon: '💼' },
  { id: 'inc-bonus', name: 'โบนัส', type: 'income', color: '#34d399', icon: '🎁' },
  { id: 'inc-other', name: 'รายได้อื่นๆ', type: 'income', color: '#6ee7b7', icon: '💰' },
  { id: 'exp-food', name: 'อาหาร', type: 'expense', color: '#f97316', icon: '🍽️' },
  { id: 'exp-transport', name: 'เดินทาง', type: 'expense', color: '#3b82f6', icon: '🚗' },
  { id: 'exp-housing', name: 'ที่อยู่อาศัย', type: 'expense', color: '#8b5cf6', icon: '🏠' },
  { id: 'exp-utilities', name: 'ค่าน้ำ/ไฟ/เน็ต', type: 'expense', color: '#06b6d4', icon: '💡' },
  { id: 'exp-shopping', name: 'ช้อปปิ้ง', type: 'expense', color: '#ec4899', icon: '🛍️' },
  { id: 'exp-health', name: 'สุขภาพ', type: 'expense', color: '#ef4444', icon: '⚕️' },
  { id: 'exp-education', name: 'การศึกษา', type: 'expense', color: '#f59e0b', icon: '📚' },
  { id: 'exp-entertainment', name: 'บันเทิง', type: 'expense', color: '#a855f7', icon: '🎬' },
  { id: 'exp-other', name: 'รายจ่ายอื่นๆ', type: 'expense', color: '#64748b', icon: '📦' },
]

const defaultSettings: Settings = {
  userName: 'ครอบครัวของฉัน',
  currency: 'THB',
  lineEnabled: false,
  lineChannelAccessToken: '',
  lineUserId: '',
  notifyOnExpense: true,
  notifyThreshold: 1000,
  scannedDefaultCategory: 'exp-other',
}

const defaultMembers: Member[] = [
  { id: 'member-me', name: 'ฉัน', color: '#3b82f6', isAdmin: true },
]
const memberColors = ['#10b981', '#f97316', '#8b5cf6', '#ec4899', '#06b6d4', '#f59e0b', '#a855f7']

export type TransactionsStatus = 'idle' | 'loading' | 'ready' | 'error'

interface Store extends AppState {
  transactionsStatus: TransactionsStatus
  transactionsError: string | null
  loadTransactions: () => Promise<void>
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => Transaction
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  addBudget: (b: Omit<Budget, 'id'>) => void
  updateBudget: (id: string, patch: Partial<Budget>) => void
  deleteBudget: (id: string) => void
  addCategory: (c: Omit<Category, 'id'>) => Category
  deleteCategory: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  addMember: (name: string) => Member
  removeMember: (id: string) => void
  setActiveMember: (id: string | null) => void
  setMemberAdmin: (id: string, isAdmin: boolean) => void
  resetAll: () => void
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      transactions: [],
      transactionsStatus: 'idle',
      transactionsError: null,
      budgets: [],
      categories: defaultCategories,
      settings: defaultSettings,
      members: defaultMembers,
      activeMemberId: defaultMembers[0].id,

      loadTransactions: async () => {
        set({ transactionsStatus: 'loading', transactionsError: null })
        try {
          const transactions = await fetchTransactions()
          set({ transactions, transactionsStatus: 'ready', transactionsError: null })
        } catch (e) {
          set({
            transactionsStatus: 'error',
            transactionsError: e instanceof Error ? e.message : 'โหลดรายการไม่สำเร็จ',
          })
        }
      },

      addTransaction: (t) => {
        const state = get()
        const tx: Transaction = {
          ...t,
          shared: t.shared ?? false,
          memberId: t.shared ? undefined : (t.memberId ?? state.activeMemberId ?? undefined),
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }
        set((s) => ({ transactions: [tx, ...s.transactions] }))
        // Persist to Postgres; the list is optimistic, so a failure shows as a banner.
        saveTransaction(tx).catch((e: unknown) => {
          set({
            transactionsStatus: 'error',
            transactionsError: e instanceof Error ? e.message : 'บันทึกรายการไม่สำเร็จ',
          })
        })
        return tx
      },
      updateTransaction: (id, patch) =>
        set((s) => {
          const tx = s.transactions.find((t) => t.id === id)
          if (!tx) return s
          const active = s.members.find((m) => m.id === s.activeMemberId)
          const isAdmin = !!active?.isAdmin
          const isOwner = tx.memberId === s.activeMemberId
          const originalAllowed = (tx.shared ?? false) ? isAdmin : isOwner || isAdmin
          if (!originalAllowed) return s
          // promoting a personal record to shared requires admin
          if (patch.shared === true && !(tx.shared ?? false) && !isAdmin) return s
          return {
            transactions: s.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
          }
        }),
      deleteTransaction: (id) =>
        set((s) => {
          const tx = s.transactions.find((t) => t.id === id)
          if (!tx) return s
          const active = s.members.find((m) => m.id === s.activeMemberId)
          const isAdmin = !!active?.isAdmin
          const isOwner = tx.memberId === s.activeMemberId
          const allowed = (tx.shared ?? false) ? isAdmin : isOwner || isAdmin
          if (!allowed) return s
          return { transactions: s.transactions.filter((t) => t.id !== id) }
        }),

      addBudget: (b) => {
        set((s) => {
          const active = s.members.find((m) => m.id === s.activeMemberId)
          const isAdmin = !!active?.isAdmin
          const scope = b.scope ?? 'shared'
          if (scope === 'shared' && !isAdmin) return s
          const budget: Budget = { ...b, id: crypto.randomUUID(), scope }
          return { budgets: [...s.budgets, budget] }
        })
      },
      updateBudget: (id, patch) =>
        set((s) => {
          const b = s.budgets.find((x) => x.id === id)
          if (!b) return s
          const active = s.members.find((m) => m.id === s.activeMemberId)
          const isAdmin = !!active?.isAdmin
          const scope = b.scope ?? 'shared'
          const isOwner = scope === 'personal' && b.memberId === s.activeMemberId
          const allowed = scope === 'shared' ? isAdmin : isOwner || isAdmin
          if (!allowed) return s
          // promoting personal budget to shared requires admin
          if (patch.scope === 'shared' && scope !== 'shared' && !isAdmin) return s
          return { budgets: s.budgets.map((x) => (x.id === id ? { ...x, ...patch } : x)) }
        }),
      deleteBudget: (id) =>
        set((s) => {
          const b = s.budgets.find((x) => x.id === id)
          if (!b) return s
          const active = s.members.find((m) => m.id === s.activeMemberId)
          const isAdmin = !!active?.isAdmin
          const scope = b.scope ?? 'shared'
          const isOwner = scope === 'personal' && b.memberId === s.activeMemberId
          const allowed = scope === 'shared' ? isAdmin : isOwner || isAdmin
          if (!allowed) return s
          return { budgets: s.budgets.filter((x) => x.id !== id) }
        }),

      addCategory: (c) => {
        const cat: Category = { ...c, id: crypto.randomUUID() }
        set((s) => ({ categories: [...s.categories, cat] }))
        return cat
      },
      deleteCategory: (id) => set((s) => ({ categories: s.categories.filter((c) => c.id !== id) })),

      updateSettings: (patch) =>
        set((s) => ({ settings: { ...s.settings, ...patch } })),

      addMember: (name) => {
        const trimmed = name.trim()
        if (!trimmed) throw new Error('name required')
        const state = get()
        const color = memberColors[state.members.length % memberColors.length]
        const m: Member = { id: crypto.randomUUID(), name: trimmed, color, isAdmin: false }
        set((s) => ({ members: [...s.members, m] }))
        return m
      },
      removeMember: (id) =>
        set((s) => {
          // prevent removing the last member
          if (s.members.length <= 1) return s
          const target = s.members.find((m) => m.id === id)
          const admins = s.members.filter((m) => m.isAdmin)
          // prevent removing the last admin
          if (target?.isAdmin && admins.length <= 1) return s
          const members = s.members.filter((m) => m.id !== id)
          const activeMemberId =
            s.activeMemberId === id
              ? (members[0]?.id ?? null)
              : s.members.some((m) => m.id === s.activeMemberId)
              ? s.activeMemberId
              : (members[0]?.id ?? null)
          return {
            members,
            activeMemberId,
            transactions: s.transactions.map((t) => (t.memberId === id ? { ...t, memberId: undefined } : t)),
          }
        }),
      setMemberAdmin: (id, isAdmin) =>
        set((s) => {
          const target = s.members.find((m) => m.id === id)
          if (!target) return s
          const admins = s.members.filter((m) => m.isAdmin)
          // prevent un-admining the last admin
          if (!isAdmin && target.isAdmin && admins.length <= 1) return s
          return { members: s.members.map((m) => (m.id === id ? { ...m, isAdmin } : m)) }
        }),
      setActiveMember: (id) =>
        set((s) => {
          if (id && s.members.some((m) => m.id === id)) return { activeMemberId: id }
          return { activeMemberId: s.members[0]?.id ?? null }
        }),

      resetAll: () =>
        set({ transactions: [], transactionsStatus: 'idle', transactionsError: null, budgets: [], categories: defaultCategories, settings: defaultSettings, members: defaultMembers, activeMemberId: defaultMembers[0].id }),
    }),
    {
      name: 'family-budget-store',
      version: 2,
      migrate: (persisted: any, _version: number) => {
        const state = persisted && typeof persisted === 'object' ? persisted : {}
        // members
        let members = Array.isArray(state.members) && state.members.length ? state.members : defaultMembers
        members = members.map((m: any) => ({
          id: m?.id || crypto.randomUUID(),
          name: m?.name || 'สมาชิก',
          color: m?.color || '#94a3b8',
          isAdmin: typeof m?.isAdmin === 'boolean' ? m.isAdmin : false,
        }))
        // ensure at least one admin
        if (!members.some((m: any) => m.isAdmin)) {
          members[0] = { ...members[0], isAdmin: true }
        }
        // active member
        let activeMemberId = state.activeMemberId
        if (!activeMemberId || !members.some((m: any) => m.id === activeMemberId)) {
          activeMemberId = members[0].id
        }
        // transactions: ensure shared flag & memberId
        const transactions = Array.isArray(state.transactions)
          ? state.transactions.map((t: any) => ({
              ...t,
              shared: typeof t?.shared === 'boolean' ? t.shared : false,
            }))
          : []
        // budgets: ensure scope & memberId
        const budgets = Array.isArray(state.budgets)
          ? state.budgets.map((b: any) => ({
              ...b,
              scope: b?.scope === 'personal' ? 'personal' : 'shared',
            }))
          : []
        return {
          ...state,
          members,
          activeMemberId,
          transactions,
          budgets,
        }
      },
    }
  )
)

export const formatMoney = (n: number, currency = 'THB') => {
  try {
    return new Intl.NumberFormat('th-TH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n)
  } catch {
    return `${n.toFixed(2)} ${currency}`
  }
}

export const monthKey = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
export const todayStr = () => new Date().toISOString().slice(0, 10)
