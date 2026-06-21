import type { ReactNode } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type StatCardColor = 'blue' | 'green' | 'orange' | 'red'

interface StatCardProps {
  title: string
  value: string | number
  icon: ReactNode
  trend?: string
  color?: StatCardColor
}

const colorClasses: Record<StatCardColor, { bg: string; text: string }> = {
  blue: {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  green: {
    bg: 'bg-green-50',
    text: 'text-green-600',
  },
  orange: {
    bg: 'bg-orange-50',
    text: 'text-orange-600',
  },
  red: {
    bg: 'bg-red-50',
    text: 'text-red-600',
  },
}

export default function StatCard({
  title,
  value,
  icon,
  trend,
  color = 'blue',
}: StatCardProps) {
  const colorClass = colorClasses[color]
  const isTrendPositive = trend?.startsWith('+')

  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-lg bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover',
      )}
    >
      <div
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-lg',
          colorClass.bg,
          colorClass.text,
        )}
      >
        {icon}
      </div>
      <div className="flex flex-1 flex-col">
        <span className="text-sm text-gray-500">{title}</span>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-2xl font-semibold text-gray-900">{value}</span>
          {trend && (
            <span
              className={cn(
                'flex items-center gap-0.5 text-xs font-medium',
                isTrendPositive ? 'text-green-600' : 'text-red-600',
              )}
            >
              {isTrendPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {trend}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
