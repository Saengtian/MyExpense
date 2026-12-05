export type TransactionType = 'income' | 'expense'

export interface Category {
  id: string
  name: string
  type: TransactionType
  color: string
  icon: string
}

export interface Member {
  id: string
  name: string
  color: string
  isAdmin?: boolean
}

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  categoryId: string
  note: string
  date: string // YYYY-MM-DD
  createdAt: string
  scanned?: boolean
  receiptImage?: string // data url (optional)
  memberId?: string // who recorded it (personal)
  shared?: boolean // family/shared expense
}

export interface Budget {
  id: string
  categoryId: string
  month: string // YYYY-MM
  limit: number
  scope: 'personal' | 'shared' // personal per member or family shared
  memberId?: string // required when scope === 'personal'
}

export interface Settings {
  userName: string
  currency: string
  lineEnabled: boolean
  lineChannelAccessToken: string
  lineUserId: string
  notifyOnExpense: boolean
  notifyThreshold: number
  scannedDefaultCategory: string
}

export interface AppState {
  transactions: Transaction[]
  budgets: Budget[]
  categories: Category[]
  settings: Settings
  members: Member[]
  activeMemberId: string | null
}
