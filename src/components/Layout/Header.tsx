import { Search, Bell, User } from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'

interface HeaderProps {
  title: string
  subtitle?: string
}

export default function Header({ title, subtitle }: HeaderProps) {
  const { currentUser } = useAppStore()

  return (
    <header
      className={cn(
        'flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6',
      )}
    >
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        {subtitle && (
          <span className="text-xs text-gray-500">{subtitle}</span>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索..."
            className={cn(
              'h-9 w-64 rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm text-gray-700 placeholder-gray-400 outline-none transition-colors',
              'focus:border-primary-300 focus:bg-white focus:ring-2 focus:ring-primary-100',
            )}
          />
        </div>

        <button
          type="button"
          className={cn(
            'relative flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors',
            'hover:bg-gray-100 hover:text-gray-700',
          )}
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500"></span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600">
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-8 w-8 rounded-full object-cover"
              />
            ) : (
              <User className="h-4 w-4" />
            )}
          </div>
          <span className="text-sm font-medium text-gray-700">
            {currentUser.name}
          </span>
        </div>
      </div>
    </header>
  )
}
