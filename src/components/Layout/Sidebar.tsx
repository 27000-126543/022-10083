import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  PackagePlus,
  PackageMinus,
  AlertTriangle,
  ClipboardList,
  BarChart3,
  Syringe,
  User,
} from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'
import type { UserRole } from '@/types'

const navItems = [
  {
    path: '/inventory',
    label: '库存总览',
    icon: LayoutDashboard,
  },
  {
    path: '/inbound',
    label: '批号入库',
    icon: PackagePlus,
  },
  {
    path: '/outbound',
    label: '领用出库',
    icon: PackageMinus,
  },
  {
    path: '/alert',
    label: '效期预警',
    icon: AlertTriangle,
  },
  {
    path: '/stocktake',
    label: '盘点记录',
    icon: ClipboardList,
  },
  {
    path: '/reports',
    label: '报表中心',
    icon: BarChart3,
  },
]

const roleLabel: Record<UserRole, string> = {
  admin: '管理员',
  nurse: '护士',
  manager: '经理',
}

export default function Sidebar() {
  const { currentUser } = useAppStore()

  return (
    <aside
      className={cn(
        'flex h-screen w-[240px] flex-col border-r border-gray-200 bg-white',
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b border-gray-200 px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-white">
          <Syringe className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold text-gray-900">
            玻尿酸库存管理系统
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-600'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                    )
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <User className="h-5 w-5" />
            )}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-900">
              {currentUser.name}
            </span>
            <span className="text-xs text-gray-500">
              {roleLabel[currentUser.role]}
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}
