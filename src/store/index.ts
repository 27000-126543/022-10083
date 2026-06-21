import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  products as initialProducts,
  suppliers as initialSuppliers,
  batches as initialBatches,
  inboundRecords as initialInboundRecords,
  outboundRecords as initialOutboundRecords,
  stocktakes as initialStocktakes,
  doctors as initialDoctors,
  customers as initialCustomers,
  alertConfig as initialAlertConfig,
  currentUser as initialCurrentUser,
} from '@/data/mockData'
import type {
  Product,
  Supplier,
  Batch,
  InboundRecord,
  OutboundRecord,
  Stocktake,
  StocktakeItem,
  Doctor,
  Customer,
  AlertConfig,
  UserRole,
  DiffReason,
} from '@/types'

interface AppState {
  products: Product[]
  suppliers: Supplier[]
  batches: Batch[]
  inboundRecords: InboundRecord[]
  outboundRecords: OutboundRecord[]
  stocktakes: Stocktake[]
  doctors: Doctor[]
  customers: Customer[]
  alertConfig: AlertConfig
  currentUser: { id: string; name: string; role: UserRole; avatar?: string }
  addBatch: (batch: Batch, record: InboundRecord) => void
  updateBatchQuantity: (batchId: string, delta: number) => void
  addOutbound: (records: OutboundRecord[]) => void
  createStocktake: (title: string, warehouse: string, batchIds: string[]) => void
  updateStocktakeItem: (
    stocktakeId: string,
    itemId: string,
    actualQty: number,
    diffReason?: DiffReason,
    remark?: string
  ) => void
  completeStocktake: (stocktakeId: string) => void
  updateAlertConfig: (config: Partial<AlertConfig>) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      products: initialProducts,
      suppliers: initialSuppliers,
      batches: initialBatches,
      inboundRecords: initialInboundRecords,
      outboundRecords: initialOutboundRecords,
      stocktakes: initialStocktakes,
      doctors: initialDoctors,
      customers: initialCustomers,
      alertConfig: initialAlertConfig,
      currentUser: initialCurrentUser,

      addBatch: (batch, record) => {
        set((state) => ({
          batches: [...state.batches, batch],
          inboundRecords: [...state.inboundRecords, record],
        }))
      },

      updateBatchQuantity: (batchId, delta) => {
        set((state) => ({
          batches: state.batches.map((batch) =>
            batch.id === batchId
              ? { ...batch, quantity: batch.quantity + delta }
              : batch
          ),
        }))
      },

      addOutbound: (records) => {
        set((state) => {
          const updatedBatches = [...state.batches]
          records.forEach((record) => {
            const batchIndex = updatedBatches.findIndex(
              (b) => b.id === record.batchId
            )
            if (batchIndex !== -1) {
              updatedBatches[batchIndex] = {
                ...updatedBatches[batchIndex],
                quantity: updatedBatches[batchIndex].quantity - record.quantity,
              }
            }
          })
          return {
            batches: updatedBatches,
            outboundRecords: [...state.outboundRecords, ...records],
          }
        })
      },

      createStocktake: (title, warehouse, batchIds) => {
        const state = get()
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
        const stocktakeId = `ST${Date.now()}`

        const items: StocktakeItem[] = batchIds.map((batchId, index) => {
          const batch = state.batches.find((b) => b.id === batchId)
          const qty = batch?.quantity ?? 0
          return {
            id: `STI${Date.now()}-${index}`,
            stocktakeId,
            batchId,
            systemQty: qty,
            actualQty: qty,
            diffQty: 0,
          }
        })

        const newStocktake: Stocktake = {
          id: stocktakeId,
          title,
          status: 'pending',
          warehouse,
          operator: state.currentUser.name,
          createdAt: now,
          items,
        }

        set((state) => ({
          stocktakes: [...state.stocktakes, newStocktake],
        }))
      },

      updateStocktakeItem: (
        stocktakeId,
        itemId,
        actualQty,
        diffReason,
        remark
      ) => {
        set((state) => ({
          stocktakes: state.stocktakes.map((stocktake) => {
            if (stocktake.id !== stocktakeId) return stocktake
            return {
              ...stocktake,
              items: stocktake.items.map((item) => {
                if (item.id !== itemId) return item
                return {
                  ...item,
                  actualQty,
                  diffQty: actualQty - item.systemQty,
                  ...(diffReason !== undefined && { diffReason }),
                  ...(remark !== undefined && { remark }),
                }
              }),
            }
          }),
        }))
      },

      completeStocktake: (stocktakeId) => {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
        set((state) => ({
          stocktakes: state.stocktakes.map((stocktake) =>
            stocktake.id === stocktakeId
              ? { ...stocktake, status: 'completed', finishedAt: now }
              : stocktake
          ),
        }))
      },

      updateAlertConfig: (config) => {
        set((state) => ({
          alertConfig: { ...state.alertConfig, ...config },
        }))
      },
    }),
    {
      name: 'ha-stock-store',
      partialize: (state) => ({
        batches: state.batches,
        inboundRecords: state.inboundRecords,
        outboundRecords: state.outboundRecords,
        stocktakes: state.stocktakes,
        alertConfig: state.alertConfig,
      }),
    }
  )
)

export default useAppStore
