import type { AlertLevel, AlertConfig } from '../types'
import { daysFromNow } from './date'

export function getAlertLevel(expiryDate: string, config: AlertConfig): AlertLevel {
  const days = daysFromNow(expiryDate)
  if (days < 0) return 'expired'
  if (days <= config.level1Days) return 'level1'
  if (days <= config.level2Days) return 'level2'
  if (days <= config.level3Days) return 'level3'
  return 'normal'
}

export function getAlertLabel(level: AlertLevel): string {
  const labels: Record<AlertLevel, string> = {
    normal: '正常',
    level3: '三级预警',
    level2: '二级预警',
    level1: '一级预警',
    expired: '已过期',
  }
  return labels[level]
}

export function getAlertColor(level: AlertLevel): string {
  const colors: Record<AlertLevel, string> = {
    normal: 'bg-green-100 text-green-800',
    level3: 'bg-yellow-100 text-yellow-800',
    level2: 'bg-orange-100 text-orange-800',
    level1: 'bg-red-100 text-red-800',
    expired: 'bg-gray-200 text-gray-600',
  }
  return colors[level]
}
