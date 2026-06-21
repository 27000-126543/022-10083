export interface Product {
  id: string
  name: string
  brand: string
  spec: string
  unitPrice: number
  category: string
}

export interface Supplier {
  id: string
  name: string
  contact: string
  phone: string
}

export interface Batch {
  id: string
  productId: string
  batchNo: string
  productionDate: string
  expiryDate: string
  quantity: number
  unitPrice: number
  supplierId: string
  warehouse: string
  coldChainCert?: string
  createdAt: string
}

export interface InboundRecord {
  id: string
  batchId: string
  quantity: number
  operator: string
  createdAt: string
  remark?: string
}

export type OutboundType = 'normal' | 'split' | 'return' | 'damage' | 'transfer'

export interface OutboundRecord {
  id: string
  batchId: string
  type: OutboundType
  quantity: number
  doctorId?: string
  customerId?: string
  projectName?: string
  operator: string
  createdAt: string
  remark?: string
}

export interface Doctor {
  id: string
  name: string
  department: string
}

export interface Customer {
  id: string
  name: string
  phone: string
}

export type StocktakeStatus = 'pending' | 'in_progress' | 'completed'

export interface Stocktake {
  id: string
  title: string
  status: StocktakeStatus
  warehouse: string
  operator: string
  createdAt: string
  finishedAt?: string
  remark?: string
  items: StocktakeItem[]
}

export type DiffReason = 'over' | 'short' | 'damaged' | 'misdelivered' | 'other'

export interface StocktakeItem {
  id: string
  stocktakeId: string
  batchId: string
  systemQty: number
  actualQty: number
  diffQty: number
  diffReason?: DiffReason
  remark?: string
}

export type AlertLevel = 'normal' | 'level3' | 'level2' | 'level1' | 'expired'

export interface AlertConfig {
  level1Days: number
  level2Days: number
  level3Days: number
}

export type UserRole = 'admin' | 'nurse' | 'manager'
