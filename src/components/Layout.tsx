import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, Receipt, PieChart, BarChart3, ScanLine, Settings as SettingsIcon, Menu, X, Wallet, Users } from 'lucide-react'
import { useStore } from '../store'

const navItems = [
  { to: '/', label: 'แดชบอร์ด', icon: LayoutDashboard },
  { to: '/transactions', label: 'รายการ', icon: Receipt },
  { to: '/budgets', label: 'งบประมาณ', icon: PieChart },
  { to: '/reports', label: 'รายงาน', icon: BarChart3 },
  { to: '/scan', label: 'สแกนบิล', icon: ScanLine },
  { to: '/members', label: 'สมาชิก', icon: Users },
  { to: '/settings', label: 'ตั้งค่า', icon: SettingsIcon },
]

export default function Layout() {
  const [open, setOpen] = useState(false)
  const settings = useStore((s) => s.settings)
  const members = useStore((s) => s.members)
  const activeMemberId = useStore((s) => s.activeMemberId)
  const setActiveMember = useStore((s) => s.setActiveMember)

  return (
    <div className="flex h-full min-h-screen">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex md:w-64 flex-col bg-slate-900 text-white">
        <div className="p-5 flex items-center gap-2 border-b border-slate-800">
          <Wallet className="text-blue-400" />
          <span className="font-bold text-lg">Family Budget</span>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                  isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`
              }
            >
              <n.icon size={18} />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-slate-800 space-y-2">
          <label className="text-xs text-slate-400">สมาชิกที่ใช้งาน</label>
          <select
            className="w-full bg-slate-800 text-white text-sm rounded-lg px-2 py-1.5 border border-slate-700"
            value={activeMemberId ?? ''}
            onChange={(e) => setActiveMember(e.target.value || null)}
          >
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
          <div className="text-xs text-slate-500">{settings.userName}</div>
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-slate-900 text-white flex flex-col">
            <div className="p-5 flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Wallet className="text-blue-400" />
                <span className="font-bold text-lg">Family Budget</span>
              </div>
              <button onClick={() => setOpen(false)}><X /></button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                      isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`
                  }
                >
                  <n.icon size={18} />
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200">
          <button onClick={() => setOpen(true)}><Menu /></button>
          <span className="font-bold text-slate-800">Family Budget</span>
          <div className="w-6" />
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
