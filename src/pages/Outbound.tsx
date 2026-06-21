import { useState, useMemo } from 'react'
import {
  PackageCheck,
  Scissors,
  Undo2,
  Trash2,
  ArrowRightLeft,
} from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'
import { daysFromNow, formatDateTime } from '@/utils/date'
import { getAlertColor } from '@/utils/alert'
import { getAlertLevel } from '@/utils/alert'
import type { OutboundType, OutboundRecord } from '@/types'

interface FIFOItem {
  batchId: string
  batchNo: string
  expiryDate: string
  quantity: number
  warehouse: string
  suggestedQty: number
  checked: boolean
}

const outboundTypes: {
  value: OutboundType
  label: string
  icon: typeof PackageCheck
  badgeColor: string
}[] = [
  {
    value: 'normal',
    label: '正常领用',
    icon: PackageCheck,
    badgeColor: 'bg-blue-100 text-blue-700',
  },
  {
    value: 'split',
    label: '拆盒',
    icon: Scissors,
    badgeColor: 'bg-purple-100 text-purple-700',
  },
  {
    value: 'return',
    label: '退回',
    icon: Undo2,
    badgeColor: 'bg-green-100 text-green-700',
  },
  {
    value: 'damage',
    label: '报损',
    icon: Trash2,
    badgeColor: 'bg-red-100 text-red-700',
  },
  {
    value: 'transfer',
    label: '转仓',
    icon: ArrowRightLeft,
    badgeColor: 'bg-orange-100 text-orange-700',
  },
]

export default function Outbound() {
  const {
    batches,
    products,
    doctors,
    customers,
    outboundRecords,
    currentUser,
    alertConfig,
    addOutbound,
  } = useAppStore()

  const [outboundType, setOutboundType] = useState<OutboundType>('normal')
  const [doctorId, setDoctorId] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [projectName, setProjectName] = useState('')
  const [productId, setProductId] = useState('')
  const [requiredQty, setRequiredQty] = useState<number>(1)
  const [fifoItems, setFifoItems] = useState<FIFOItem[]>([])
  const [remark, setRemark] = useState('')

  const showRelation = outboundType === 'normal' || outboundType === 'split'

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  )
  const doctorMap = useMemo(
    () => new Map(doctors.map((d) => [d.id, d])),
    [doctors]
  )
  const customerMap = useMemo(
    () => new Map(customers.map((c) => [c.id, c])),
    [customers]
  )
  const batchMap = useMemo(
    () => new Map(batches.map((b) => [b.id, b])),
    [batches]
  )

  const handleProductChange = (pid: string) => {
    setProductId(pid)
    if (pid && requiredQty > 0) {
      generateFIFO(pid, requiredQty)
    } else {
      setFifoItems([])
    }
  }

  const handleQtyChange = (qty: number) => {
    setRequiredQty(qty)
    if (productId && qty > 0) {
      generateFIFO(productId, qty)
    } else {
      setFifoItems([])
    }
  }

  const generateFIFO = (pid: string, qty: number) => {
    const productBatches = batches
      .filter((b) => b.productId === pid && b.quantity > 0)
      .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))

    let remaining = qty
    const items: FIFOItem[] = []

    for (const batch of productBatches) {
      if (remaining <= 0) break
      const take = Math.min(remaining, batch.quantity)
      items.push({
        batchId: batch.id,
        batchNo: batch.batchNo,
        expiryDate: batch.expiryDate,
        quantity: batch.quantity,
        warehouse: batch.warehouse,
        suggestedQty: take,
        checked: true,
      })
      remaining -= take
    }

    setFifoItems(items)
  }

  const updateFifoItem = (
    index: number,
    field: keyof FIFOItem,
    value: number | boolean
  ) => {
    setFifoItems((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    )
  }

  const totalSuggestedQty = fifoItems
    .filter((item) => item.checked)
    .reduce((sum, item) => sum + item.suggestedQty, 0)

  const handleConfirm = () => {
    if (!productId) {
      alert('请选择产品')
      return
    }
    if (showRelation && !doctorId) {
      alert('请选择主治医生')
      return
    }
    if (showRelation && !customerId) {
      alert('请选择顾客姓名')
      return
    }
    if (totalSuggestedQty <= 0) {
      alert('请选择出库批次和数量')
      return
    }

    const now = new Date().toISOString().replace('T', ' ').slice(0, 19)
    const records: OutboundRecord[] = fifoItems
      .filter((item) => item.checked && item.suggestedQty > 0)
      .map((item, idx) => ({
        id: `OB${Date.now()}-${idx}`,
        batchId: item.batchId,
        type: outboundType,
        quantity: item.suggestedQty,
        doctorId: showRelation ? doctorId : undefined,
        customerId: showRelation ? customerId : undefined,
        projectName: showRelation ? projectName || undefined : undefined,
        operator: currentUser.name,
        createdAt: now,
        remark: remark || undefined,
      }))

    addOutbound(records)

    setOutboundType('normal')
    setDoctorId('')
    setCustomerId('')
    setProjectName('')
    setProductId('')
    setRequiredQty(1)
    setFifoItems([])
    setRemark('')

    alert('出库成功')
  }

  const handleCancel = () => {
    setOutboundType('normal')
    setDoctorId('')
    setCustomerId('')
    setProjectName('')
    setProductId('')
    setRequiredQty(1)
    setFifoItems([])
    setRemark('')
  }

  const recentRecords = [...outboundRecords]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10)

  const getOutboundTypeInfo = (type: OutboundType) => {
    return outboundTypes.find((t) => t.value === type)!
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">领用出库</h1>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">出库类型</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {outboundTypes.map((type) => {
            const Icon = type.icon
            const selected = outboundType === type.value
            return (
              <button
                key={type.value}
                onClick={() => setOutboundType(type.value)}
                className={cn(
                  'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200',
                  selected
                    ? 'border-primary-500 bg-primary-50 text-primary-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                )}
              >
                <Icon className="w-6 h-6" />
                <span className="text-sm font-medium">{type.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {showRelation && (
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">
            领用关联
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label label-required">主治医生</label>
              <select
                className="select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
              >
                <option value="">请选择医生</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} - {d.department}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label label-required">顾客姓名</label>
              <select
                className="select"
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
              >
                <option value="">请选择顾客</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} - {c.phone}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">治疗项目</label>
              <input
                type="text"
                className="input"
                placeholder="如：玻尿酸填充-苹果肌"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">产品选择</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="label label-required">产品</label>
            <select
              className="select"
              value={productId}
              onChange={(e) => handleProductChange(e.target.value)}
            >
              <option value="">请选择产品</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} - {p.name} ({p.spec})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label label-required">需求数量</label>
            <input
              type="number"
              className="input"
              min={1}
              value={requiredQty}
              onChange={(e) => handleQtyChange(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {fifoItems.length > 0 && (
        <div className="card p-6">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-slate-800">
              先进先出 - 系统推荐出库批号
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              以下批号按有效期由近到远排序，请优先出库
            </p>
          </div>
          <div className="space-y-3">
            {fifoItems.map((item, index) => {
              const daysLeft = daysFromNow(item.expiryDate)
              const alertLevel = getAlertLevel(item.expiryDate, alertConfig)
              return (
                <div
                  key={item.batchId}
                  className="flex flex-wrap items-center gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50/50"
                >
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 text-primary-600 text-sm font-semibold">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-[140px]">
                    <div className="text-sm font-medium text-slate-800">
                      批号：{item.batchNo}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      有效期：{item.expiryDate}
                    </div>
                  </div>
                  <span
                    className={cn(
                      'badge',
                      getAlertColor(alertLevel)
                    )}
                  >
                    {daysLeft >= 0 ? `剩余 ${daysLeft} 天` : `已过期 ${-daysLeft} 天`}
                  </span>
                  <div className="text-sm text-slate-600">
                    当前库存：
                    <span className="font-semibold text-slate-800">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600">出库数量：</span>
                    <input
                      type="number"
                      className="w-20 input"
                      min={0}
                      max={item.quantity}
                      value={item.suggestedQty}
                      onChange={(e) =>
                        updateFifoItem(
                          index,
                          'suggestedQty',
                          Math.min(item.quantity, Math.max(0, Number(e.target.value)))
                        )
                      }
                    />
                  </div>
                  <div className="text-sm text-slate-600">
                    仓库：
                    <span className="font-medium text-slate-800">
                      {item.warehouse}
                    </span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                      checked={item.checked}
                      onChange={(e) =>
                        updateFifoItem(index, 'checked', e.target.checked)
                      }
                    />
                    <span className="text-sm text-slate-700">勾选</span>
                  </label>
                </div>
              )
            })}
          </div>
          <div className="mt-4 text-sm text-slate-600">
            合计出库数量：
            <span className="font-semibold text-primary-600 text-base">
              {totalSuggestedQty}
            </span>
          </div>
        </div>
      )}

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">出库确认</h2>
        <div className="mb-4">
          <label className="label">备注</label>
          <textarea
            className="input"
            rows={2}
            placeholder="请输入备注信息（可选）"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-3">
          <button className="btn-ghost" onClick={handleCancel}>
            取消
          </button>
          <button className="btn-primary" onClick={handleConfirm}>
            确认出库
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">
          最近出库记录
        </h2>
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>出库时间</th>
                <th>类型</th>
                <th>产品名称</th>
                <th>批号</th>
                <th>数量</th>
                <th>医生</th>
                <th>顾客</th>
                <th>项目</th>
                <th>操作人</th>
              </tr>
            </thead>
            <tbody>
              {recentRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-slate-400">
                    暂无出库记录
                  </td>
                </tr>
              ) : (
                recentRecords.map((record) => {
                  const batch = batchMap.get(record.batchId)
                  const product = batch ? productMap.get(batch.productId) : null
                  const typeInfo = getOutboundTypeInfo(record.type)
                  const doctor = record.doctorId
                    ? doctorMap.get(record.doctorId)
                    : null
                  const customer = record.customerId
                    ? customerMap.get(record.customerId)
                    : null
                  return (
                    <tr key={record.id}>
                      <td>{formatDateTime(record.createdAt)}</td>
                      <td>
                        <span className={cn('badge', typeInfo.badgeColor)}>
                          {typeInfo.label}
                        </span>
                      </td>
                      <td>{product?.name || '-'}</td>
                      <td>{batch?.batchNo || '-'}</td>
                      <td>{record.quantity}</td>
                      <td>{doctor?.name || '-'}</td>
                      <td>{customer?.name || '-'}</td>
                      <td>{record.projectName || '-'}</td>
                      <td>{record.operator}</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
