import type { Batch, Product, AlertConfig, AlertLevel } from '../types'
import { getAlertLevel, getAlertLabel } from './alert'
import { daysFromNow } from './date'

export interface CSVHeader {
  key: string
  label: string
}

export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string,
  headers: CSVHeader[]
): void {
  const headerRow = headers.map((h) => h.label).join(',')
  const dataRows = data.map((row) =>
    headers
      .map((h) => {
        const value = row[h.key]
        if (value === undefined || value === null) return ''
        const str = String(value)
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`
        }
        return str
      })
      .join(',')
  )
  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  const url = URL.createObjectURL(blob)
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  link.style.visibility = 'hidden'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export interface NearExpiryItem {
  batchId: string
  batchNo: string
  productName: string
  brand: string
  spec: string
  expiryDate: string
  daysLeft: number
  quantity: number
  unitPrice: number
  totalValue: number
  warehouse: string
  alertLevel: AlertLevel
  alertLabel: string
}

export function generateNearExpiryList(
  batches: Batch[],
  products: Product[],
  config: AlertConfig
): NearExpiryItem[] {
  const productMap = new Map(products.map((p) => [p.id, p]))

  return batches
    .map((batch) => {
      const product = productMap.get(batch.productId)
      if (!product) return null
      const alertLevel = getAlertLevel(batch.expiryDate, config)
      const daysLeft = daysFromNow(batch.expiryDate)

      return {
        batchId: batch.id,
        batchNo: batch.batchNo,
        productName: product.name,
        brand: product.brand,
        spec: product.spec,
        expiryDate: batch.expiryDate,
        daysLeft,
        quantity: batch.quantity,
        unitPrice: batch.unitPrice,
        totalValue: batch.quantity * batch.unitPrice,
        warehouse: batch.warehouse,
        alertLevel,
        alertLabel: getAlertLabel(alertLevel),
      }
    })
    .filter((item): item is NearExpiryItem => item !== null && item.alertLevel !== 'normal')
    .sort((a, b) => a.daysLeft - b.daysLeft)
}
