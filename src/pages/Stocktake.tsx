import { useState, useMemo } from 'react'
import { Plus, X, Scan, ArrowLeft, ClipboardList } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import { formatDateTime } from '@/utils/date'
import type { Stocktake as StocktakeType, DiffReason } from '@/types'

type ViewMode = 'list' | 'detail'

const diffReasonMap: Record<DiffReason, string> = {
  over: '盘盈',
  short: '盘亏',
  damaged: '破损',
  misdelivered: '错发',
  other: '其他',
}

function StatusBadge({ status }: { status: StocktakeType['status'] }) {
  const config = {
    pending: { label: '待开始', className: 'bg-gray-100 text-gray-600' },
    in_progress: { label: '进行中', className: 'bg-blue-100 text-blue-600' },
    completed: { label: '已完成', className: 'bg-green-100 text-green-600' },
  } as const
  const { label, className } = config[status]
  return <span className={cn('badge', className)}>{label}</span>
}

export default function Stocktake() {
  const {
    stocktakes,
    batches,
    products,
    createStocktake,
    updateStocktakeItem,
    completeStocktake,
  } = useAppStore()

  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [selectedStocktake, setSelectedStocktake] = useState<StocktakeType | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [scanCode, setScanCode] = useState('')

  const [formTitle, setFormTitle] = useState('')
  const [formWarehouse, setFormWarehouse] = useState('A仓')
  const [formBrands, setFormBrands] = useState<string[]>([])
  const [formRemark, setFormRemark] = useState('')

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand))
    return Array.from(set)
  }, [products])

  const productMap = useMemo(() => {
    return new Map(products.map((p) => [p.id, p]))
  }, [products])

  const batchMap = useMemo(() => {
    return new Map(batches.map((b) => [b.id, b]))
  }, [batches])

  const handleOpenDetail = (stocktake: StocktakeType) => {
    setSelectedStocktake(stocktake)
    setViewMode('detail')
    setScanCode('')
  }

  const handleBackToList = () => {
    setViewMode('list')
    setSelectedStocktake(null)
    setScanCode('')
  }

  const handleBrandToggle = (brand: string) => {
    setFormBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    )
  }

  const handleCreate = () => {
    if (!formTitle.trim()) return

    const filteredBatches = batches.filter((b) => {
      const product = productMap.get(b.productId)
      if (!product) return false
      if (formBrands.length > 0 && !formBrands.includes(product.brand)) return false
      if (formWarehouse !== '全部' && !b.warehouse.startsWith(formWarehouse)) return false
      return true
    })

    const batchIds = filteredBatches.map((b) => b.id)
    const warehouseStr = formWarehouse === '全部' ? '全部仓库' : formWarehouse

    createStocktake(formTitle, warehouseStr, batchIds)

    setShowCreateModal(false)
    setFormTitle('')
    setFormWarehouse('A仓')
    setFormBrands([])
    setFormRemark('')
  }

  const getDetailItems = () => {
    if (!selectedStocktake) return []
    const current = stocktakes.find((s) => s.id === selectedStocktake.id)
    if (!current) return []

    let items = current.items
    if (scanCode.trim()) {
      items = items.filter((item) => {
        const batch = batchMap.get(item.batchId)
        return batch?.batchNo.toLowerCase().includes(scanCode.trim().toLowerCase())
      })
    }
    return items
  }

  const currentStocktake = useMemo(() => {
    if (!selectedStocktake) return null
    return stocktakes.find((s) => s.id === selectedStocktake.id) || null
  }, [selectedStocktake, stocktakes])

  const diffSummary = useMemo(() => {
    if (!currentStocktake) return { overTotal: 0, shortTotal: 0 }
    let overTotal = 0
    let shortTotal = 0
    currentStocktake.items.forEach((item) => {
      if (item.diffQty > 0) overTotal += item.diffQty
      if (item.diffQty < 0) shortTotal += Math.abs(item.diffQty)
    })
    return { overTotal, shortTotal }
  }, [currentStocktake])

  const progressInfo = useMemo(() => {
    if (!currentStocktake) return { counted: 0, total: 0, percent: 0 }
    const total = currentStocktake.items.length
    const counted = currentStocktake.items.filter((i) => i.actualQty !== null && i.actualQty !== undefined).length
    const percent = total === 0 ? 0 : Math.round((counted / total) * 100)
    return { counted, total, percent }
  }, [currentStocktake])

  if (viewMode === 'detail' && currentStocktake) {
    const detailItems = getDetailItems()

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBackToList}
            className="btn-ghost -ml-2"
          >
            <ArrowLeft className="h-4 w-4" />
            返回列表
          </button>
        </div>

        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-slate-900">
                  盘点单号：{currentStocktake.id}
                </h2>
                <StatusBadge status={currentStocktake.status} />
              </div>
              <div className="flex flex-wrap gap-6 text-sm text-slate-600">
                <span>标题：{currentStocktake.title}</span>
                <span>仓库：{currentStocktake.warehouse}</span>
                <span>操作人：{currentStocktake.operator}</span>
                <span>创建时间：{formatDateTime(currentStocktake.createdAt)}</span>
                {currentStocktake.finishedAt && (
                  <span>完成时间：{formatDateTime(currentStocktake.finishedAt)}</span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-slate-600">盘点进度</span>
              <span className="font-medium text-slate-900">
                {progressInfo.counted} / {progressInfo.total} ({progressInfo.percent}%)
              </span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-primary-500 transition-all duration-300"
                style={{ width: `${progressInfo.percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center gap-3">
            <ClipboardList className="h-5 w-5 text-primary-600" />
            <h3 className="text-base font-semibold text-slate-900">盘点明细</h3>
          </div>

          <div className="mb-4 flex items-center gap-3">
            <div className="relative flex-1 max-w-md">
              <Scan className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="输入批号快速定位..."
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                className="input pl-9"
              />
            </div>
            {scanCode && (
              <button
                onClick={() => setScanCode('')}
                className="btn-ghost text-sm"
              >
                <X className="h-4 w-4" />
                清除
              </button>
            )}
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>品牌</th>
                  <th>产品</th>
                  <th>规格</th>
                  <th>批号</th>
                  <th className="text-right">系统数量</th>
                  <th className="text-right">实盘数量</th>
                  <th className="text-right">差异数</th>
                  <th>差异原因</th>
                  <th>备注</th>
                </tr>
              </thead>
              <tbody>
                {detailItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      暂无匹配数据
                    </td>
                  </tr>
                ) : (
                  detailItems.map((item) => {
                    const batch = batchMap.get(item.batchId)
                    const product = batch ? productMap.get(batch.productId) : null
                    const isEditable = currentStocktake.status !== 'completed'
                    const diffColor =
                      item.diffQty === 0
                        ? 'text-slate-500'
                        : item.diffQty > 0
                        ? 'text-green-600'
                        : 'text-red-600'

                    return (
                      <tr key={item.id}>
                        <td>{product?.brand || '-'}</td>
                        <td>{product?.name || '-'}</td>
                        <td>{product?.spec || '-'}</td>
                        <td className="font-mono text-xs">{batch?.batchNo || '-'}</td>
                        <td className="text-right">{item.systemQty}</td>
                        <td className="text-right">
                          {isEditable ? (
                            <input
                              type="number"
                              min={0}
                              value={item.actualQty}
                              onChange={(e) =>
                                updateStocktakeItem(
                                  currentStocktake.id,
                                  item.id,
                                  Number(e.target.value) || 0,
                                  item.diffReason,
                                  item.remark
                                )
                              }
                              className="input w-24 text-right"
                            />
                          ) : (
                            <span>{item.actualQty}</span>
                          )}
                        </td>
                        <td className={cn('text-right font-medium', diffColor)}>
                          {item.diffQty > 0 ? `+${item.diffQty}` : item.diffQty}
                        </td>
                        <td>
                          {isEditable ? (
                            <select
                              value={item.diffReason || ''}
                              onChange={(e) =>
                                updateStocktakeItem(
                                  currentStocktake.id,
                                  item.id,
                                  item.actualQty,
                                  (e.target.value as DiffReason) || undefined,
                                  item.remark
                                )
                              }
                              className="select w-28"
                            >
                              <option value="">--</option>
                              {Object.entries(diffReasonMap).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                          ) : (
                            item.diffReason ? diffReasonMap[item.diffReason] : '-'
                          )}
                        </td>
                        <td>
                          {isEditable ? (
                            <input
                              type="text"
                              value={item.remark || ''}
                              onChange={(e) =>
                                updateStocktakeItem(
                                  currentStocktake.id,
                                  item.id,
                                  item.actualQty,
                                  item.diffReason,
                                  e.target.value
                                )
                              }
                              className="input w-32"
                              placeholder="备注"
                            />
                          ) : (
                            item.remark || '-'
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-6 rounded-lg bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">盘盈总数：</span>
              <span className="text-lg font-semibold text-green-600">
                +{diffSummary.overTotal}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-600">盘亏总数：</span>
              <span className="text-lg font-semibold text-red-600">
                -{diffSummary.shortTotal}
              </span>
            </div>
          </div>
        </div>

        {currentStocktake.status !== 'completed' && (
          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={handleBackToList}>
              保存
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                completeStocktake(currentStocktake.id)
              }}
            >
              完成盘点
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-900">盘点管理</h1>
        <button
          className="btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          <Plus className="h-4 w-4" />
          创建盘点单
        </button>
      </div>

      <div className="card">
        <div className="table-container border-0">
          <table className="data-table">
            <thead>
              <tr>
                <th>盘点单号</th>
                <th>标题</th>
                <th>仓库</th>
                <th>状态</th>
                <th>创建时间</th>
                <th>完成时间</th>
                <th>操作人</th>
                <th className="text-right">明细数量</th>
                <th className="text-right">差异数</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {stocktakes.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <ClipboardList className="h-10 w-10 text-slate-300" />
                      <span>暂无盘点记录</span>
                    </div>
                  </td>
                </tr>
              ) : (
                stocktakes.map((s) => {
                  const diffCount = s.items.reduce(
                    (acc, item) => acc + (item.diffQty !== 0 ? 1 : 0),
                    0
                  )
                  return (
                    <tr key={s.id}>
                      <td className="font-mono text-xs">{s.id}</td>
                      <td className="font-medium text-slate-900">{s.title}</td>
                      <td>{s.warehouse}</td>
                      <td>
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="text-slate-600">{formatDateTime(s.createdAt)}</td>
                      <td className="text-slate-600">
                        {s.finishedAt ? formatDateTime(s.finishedAt) : '-'}
                      </td>
                      <td>{s.operator}</td>
                      <td className="text-right">{s.items.length}</td>
                      <td
                        className={cn(
                          'text-right font-medium',
                          diffCount > 0 ? 'text-orange-600' : 'text-slate-500'
                        )}
                      >
                        {diffCount}
                      </td>
                      <td className="text-right">
                        {s.status === 'completed' ? (
                          <button
                            className="btn-ghost text-sm"
                            onClick={() => handleOpenDetail(s)}
                          >
                            查看报告
                          </button>
                        ) : (
                          <button
                            className="btn-secondary text-sm"
                            onClick={() => handleOpenDetail(s)}
                          >
                            继续盘点
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-xl animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">创建盘点单</h2>
              <button
                className="btn-ghost -mr-2"
                onClick={() => setShowCreateModal(false)}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="label label-required">盘点标题</label>
                <input
                  type="text"
                  placeholder="例如：2026年6月月度盘点"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label className="label">盘点仓库</label>
                <select
                  value={formWarehouse}
                  onChange={(e) => setFormWarehouse(e.target.value)}
                  className="select"
                >
                  <option value="A仓">A仓</option>
                  <option value="B仓">B仓</option>
                  <option value="全部">全部</option>
                </select>
              </div>

              <div>
                <label className="label">盘点范围（品牌）</label>
                <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {brands.map((brand) => {
                    const checked = formBrands.includes(brand)
                    return (
                      <label
                        key={brand}
                        className={cn(
                          'inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                          checked
                            ? 'bg-primary-100 text-primary-700'
                            : 'bg-white text-slate-600 hover:bg-slate-100'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleBrandToggle(brand)}
                          className="sr-only"
                        />
                        {brand}
                      </label>
                    )
                  })}
                  {formBrands.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFormBrands([])}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      清除全部
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="label">备注</label>
                <textarea
                  rows={3}
                  placeholder="可选备注信息"
                  value={formRemark}
                  onChange={(e) => setFormRemark(e.target.value)}
                  className="input resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 px-6 py-4">
              <button
                className="btn-ghost"
                onClick={() => setShowCreateModal(false)}
              >
                取消
              </button>
              <button
                className="btn-primary"
                disabled={!formTitle.trim()}
                onClick={handleCreate}
              >
                创建
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
