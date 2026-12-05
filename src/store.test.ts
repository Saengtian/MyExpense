import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from './store'

beforeEach(() => {
  localStorage.clear()
  useStore.getState().resetAll()
})

describe('member guards', () => {
  it('prevents removing the last member', () => {
    const { removeMember, members } = useStore.getState()
    const only = members[0].id
    removeMember(only)
    expect(useStore.getState().members).toHaveLength(1)
  })

  it('prevents removing the last admin via removeMember', () => {
    const s = useStore.getState()
    // add a non-admin member so removal of admin is the only admin
    s.addMember('Other')
    const adminId = useStore.getState().members.find((m) => m.isAdmin)!.id
    const before = useStore.getState().members.length
    useStore.getState().removeMember(adminId)
    expect(useStore.getState().members).toHaveLength(before)
    expect(useStore.getState().members.some((m) => m.id === adminId)).toBe(true)
  })

  it('prevents un-admining the last admin', () => {
    const s = useStore.getState()
    const adminId = s.members.find((m) => m.isAdmin)!.id
    useStore.getState().setMemberAdmin(adminId, false)
    expect(useStore.getState().members.find((m) => m.id === adminId)?.isAdmin).toBe(true)
  })

  it('keeps activeMemberId valid after removing active member', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!.id
    useStore.getState().setActiveMember(other)
    const active = useStore.getState().activeMemberId!
    useStore.getState().removeMember(active)
    const next = useStore.getState().activeMemberId
    expect(next).not.toBeNull()
    expect(useStore.getState().members.some((m) => m.id === next)).toBe(true)
  })

  it('falls back activeMemberId when set to invalid id', () => {
    useStore.getState().setActiveMember('nope')
    const next = useStore.getState().activeMemberId
    expect(next).not.toBeNull()
    expect(useStore.getState().members.some((m) => m.id === next)).toBe(true)
  })
})

describe('transaction permission guards', () => {
  it('non-admin non-owner cannot update another personal transaction', () => {
    const s = useStore.getState()
    // make two members, first admin, second active non-admin
    s.addMember('Other')
    const admin = useStore.getState().members.find((m) => m.isAdmin)!
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    // transaction owned by admin (personal)
    useStore.setState({ activeMemberId: admin.id })
    const tx = useStore.getState().addTransaction({ type: 'expense', amount: 10, categoryId: 'exp-other', note: 'x', date: '2026-12-01' })
    // switch to non-admin other
    useStore.getState().setActiveMember(other.id)
    const before = useStore.getState().transactions.find((t) => t.id === tx.id)!.amount
    useStore.getState().updateTransaction(tx.id, { amount: 999 })
    const after = useStore.getState().transactions.find((t) => t.id === tx.id)!.amount
    expect(after).toBe(before)
  })

  it('owner can update own personal transaction', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    useStore.getState().setActiveMember(other.id)
    const tx = useStore.getState().addTransaction({ type: 'expense', amount: 10, categoryId: 'exp-other', note: 'x', date: '2026-12-01' })
    useStore.getState().updateTransaction(tx.id, { amount: 20 })
    expect(useStore.getState().transactions.find((t) => t.id === tx.id)!.amount).toBe(20)
  })

  it('admin can update shared transaction; non-admin cannot', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const admin = useStore.getState().members.find((m) => m.isAdmin)!
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    // admin creates shared
    useStore.getState().setActiveMember(admin.id)
    const tx = useStore.getState().addTransaction({ type: 'expense', amount: 10, categoryId: 'exp-other', note: 'x', date: '2026-12-01', shared: true })
    // non-admin tries update
    useStore.getState().setActiveMember(other.id)
    useStore.getState().updateTransaction(tx.id, { amount: 999 })
    expect(useStore.getState().transactions.find((t) => t.id === tx.id)!.amount).toBe(10)
    // admin updates
    useStore.getState().setActiveMember(admin.id)
    useStore.getState().updateTransaction(tx.id, { amount: 20 })
    expect(useStore.getState().transactions.find((t) => t.id === tx.id)!.amount).toBe(20)
  })

  it('non-admin cannot delete shared transaction', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    const tx = useStore.getState().addTransaction({ type: 'expense', amount: 10, categoryId: 'exp-other', note: 'x', date: '2026-12-01', shared: true })
    useStore.getState().setActiveMember(other.id)
    useStore.getState().deleteTransaction(tx.id)
    expect(useStore.getState().transactions.some((t) => t.id === tx.id)).toBe(true)
  })

  it('non-admin cannot promote personal transaction to shared', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    useStore.getState().setActiveMember(other.id)
    const tx = useStore.getState().addTransaction({ type: 'expense', amount: 10, categoryId: 'exp-other', note: 'x', date: '2026-12-01' })
    useStore.getState().updateTransaction(tx.id, { shared: true })
    expect(useStore.getState().transactions.find((t) => t.id === tx.id)!.shared).toBe(false)
  })
})

describe('budget permission guards', () => {
  it('non-admin cannot add shared budget', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    useStore.getState().setActiveMember(other.id)
    const before = useStore.getState().budgets.length
    useStore.getState().addBudget({ categoryId: 'exp-food', month: '2026-12', limit: 100, scope: 'shared' })
    expect(useStore.getState().budgets.length).toBe(before)
  })

  it('non-admin cannot update/delete shared budget', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const admin = useStore.getState().members.find((m) => m.isAdmin)!
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    useStore.getState().setActiveMember(admin.id)
    useStore.getState().addBudget({ categoryId: 'exp-food', month: '2026-12', limit: 100, scope: 'shared' })
    const b = useStore.getState().budgets[0]
    useStore.getState().setActiveMember(other.id)
    useStore.getState().updateBudget(b.id, { limit: 200 })
    useStore.getState().deleteBudget(b.id)
    const still = useStore.getState().budgets.find((x) => x.id === b.id)
    expect(still).toBeDefined()
    expect(still!.limit).toBe(100)
  })

  it('owner can update own personal budget', () => {
    const s = useStore.getState()
    s.addMember('Other')
    const other = useStore.getState().members.find((m) => m.name === 'Other')!
    useStore.getState().setActiveMember(other.id)
    useStore.getState().addBudget({ categoryId: 'exp-food', month: '2026-12', limit: 100, scope: 'personal', memberId: other.id })
    const b = useStore.getState().budgets[0]
    useStore.getState().updateBudget(b.id, { limit: 150 })
    expect(useStore.getState().budgets.find((x) => x.id === b.id)!.limit).toBe(150)
  })
})
