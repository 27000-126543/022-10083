import { useState, useMemo } from 'react'
import { Download, Eye } from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'
import { daysFromNow } from '@/utils/date'
import { getAlertLevel, getAlertColor, getAlertLabel } from '@/utils/alert'
import { generateNearExpiryList, exportToCSV } from '@/utils/export'
import type { AlertLevel, AlertConfig } from '@/types'

type AlertTab = 'all' | AlertLevel

const tabs: { value: AlertTab; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'level1', label: '一级预警' },
  { value: 'level2', label: '二级预警' },
  { value: 'level3', label: '三级预警' },
  { value: 'expired', label: '已过期' },
]

const levelColors: Record<AlertLevel, string> = {
  normal: 'bg-green-500',
  level3: 'bg-yellow-500',
  level2: 'bg-orange-500',
  level1: 'bg-red-500',
  expired: 'bg-gray-400',
}

export default function Alert() {
  const {
    batches,
    products,
    suppliers,
    alertConfig,
    updateAlertConfig,
  } = useAppStore()

  const [localConfig, setLocalConfig] = useState<AlertConfig>(alertConfig)
  const [activeTab, setActiveTab] = useState<AlertTab>('all')

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  )
  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers]
  )

  const alertItems = useMemo(() => {
    return batches
      .map((batch) => {
        const product = productMap.get(batch.productId)
        const supplier = supplierMap.get(batch.supplierId)
        const alertLevel = getAlertLevel(batch.expiryDate, alertConfig)
        const daysLeft = daysFromNow(batch.expiryDate)
        return {
          batch,
          product,
          supplier,
          alertLevel,
          daysLeft,
        }
      })
      .filter((item) => item.alertLevel !== 'normal' && item.product)
      .sort((a, b) => a.daysLeft - b.daysLeft)
  }, [batches, productMap, supplierMap, alertConfig])

  const stats = useMemo(() => {
    const result: Record<
      AlertLevel,
      { batchCount: number; qtyCount: number }
    > = {
      normal: { batchCount: 0, qtyCount: 0 },
      level1: { batchCount: 0, qtyCount: 0 },
      level2: { batchCount: 0, qtyCount: 0 },
      level3: { batchCount: 0, qtyCount: 0 },
      expired: { batchCount: 0, qtyCount: 0 },
    }
    for (const item of alertItems) {
      result[item.alertLevel].batchCount += 1
      result[item.alertLevel].qtyCount += item.batch.quantity
    }
    return result
  }, [alertItems])

  const tabCounts = useMemo(() => {
    const counts: Record<AlertTab, number> = {
      all: alertItems.length,
      level1: stats.level1.batchCount,
      level2: stats.level2.batchCount,
      level3: stats.level3.batchCount,
      expired: stats.expired.batchCount,
      normal: 0,
    }
    return counts
  }, [alertItems, stats])

  const filteredItems = useMemo(() => {
    if (activeTab === 'all') return alertItems
    return alertItems.filter((item) => item.alertLevel === activeTab)
  }, [alertItems, activeTab])

  const handleSaveConfig = () => {
    if (
      localConfig.level1Days <= 0 ||
      localConfig.level2Days <= 0 ||
      localConfig.level3Days <= 0
    ) {
      alert('预警天数必须大于 0')
      return
    }
    if (
      localConfig.level1Days >= localConfig.level2Days ||
      localConfig.level2Days >= localConfig.level3Days
    ) {
      alert('预警天数需满足：一级 < 二级 < 三级')
      return
    }
    updateAlertConfig(localConfig)
    alert('配置保存成功')
  }

  const handleExportSingle = (batchId: string) => {
    const item = alertItems.find((i) => i.batch.id === batchId)
    if (!item || !item.product) return
    const list = generateNearExpiryList(batches, products, alertConfig).filter(
      (i) => i.batchId === batchId
    )
    exportToCSV(
      list,
      `消耗清单_${item.product.name}_${item.batch.batchNo}.csv`,
      [
        { key: 'batchNo', label: '批号' },
        { key: 'productName', label: '产品名称' },
        { key: 'brand', label: '品牌' },
        { key: 'spec', label: '规格' },
        { key: 'expiryDate', label: '有效期' },
        { key: 'daysLeft', label: '剩余天数' },
        { key: 'quantity', label: '数量' },
        { key: 'unitPrice', label: '单价(元)' },
        { key: 'totalValue', label: '总价值(元)' },
        { key: 'warehouse', label: '仓库' },
        { key: 'alertLabel', label: '预警级别' },
      ]
    )
  }

  const handleExportAll = () => {
    const list = generateNearExpiryList(
      batches,
      products,
      alertConfig
    ).filter((item) => {
      if (activeTab === 'all') return true
      return item.alertLevel === activeTab
    })
    const filename =
      activeTab === 'all'
        ? '近效期消耗清单.csv'
        : `近效期消耗清单_${getAlertLabel(activeTab)}.csv`
    exportToCSV(list, filename, [
      { key: 'batchNo', label: '批号' },
      { key: 'productName', label: '产品名称' },
      { key: 'brand', label: '品牌' },
      { key: 'spec', label: '规格' },
      { key: 'expiryDate', label: '有效期' },
      { key: 'daysLeft', label: '剩余天数' },
      { key: 'quantity', label: '数量' },
      { key: 'unitPrice', label: '单价(元)' },
      { key: 'totalValue', label: '总价值(元)' },
      { key: 'warehouse', label: '仓库' },
      { key: 'alertLabel', label: '预警级别' },
    ])
  }

  const handleViewDetail = (batchId: string) => {
    const item = alertItems.find((i) => i.batch.id === batchId)
    if (!item || !item.product) return
    alert(
      `产品：${item.product.name}\n批号：${item.batch.batchNo}\n数量：${item.batch.quantity}\n有效期：${item.batch.expiryDate}\n仓库：${item.batch.warehouse}\n供应商：${item.supplier?.name || '-'}`
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-800">效期预警</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-2">
            效期预警设置
          </h2>
          <p className="text-sm text-slate-500 mb-5">
            根据剩余天数自动对库存进行颜色分级提醒
          </p>
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded bg-red-500 flex-shrink-0" />
              <span className="badge bg-red-100 text-red-700">紧急</span>
              <span className="text-sm text-slate-700 flex-1">
                一级预警（红色）：剩余天数 ≤
              </span>
              <input
                type="number"
                className="w-20 input"
                min={1}
                value={localConfig.level1Days}
                onChange={(e) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    level1Days: Number(e.target.value),
                  }))
                }
              />
              <span className="text-sm text-slate-500">天</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded bg-orange-500 flex-shrink-0" />
              <span className="badge bg-orange-100 text-orange-700">临期</span>
              <span className="text-sm text-slate-700 flex-1">
                二级预警（橙色）：剩余天数 ≤
              </span>
              <input
                type="number"
                className="w-20 input"
                min={1}
                value={localConfig.level2Days}
                onChange={(e) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    level2Days: Number(e.target.value),
                  }))
                }
              />
              <span className="text-sm text-slate-500">天</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-4 h-4 rounded bg-yellow-500 flex-shrink-0" />
              <span className="badge bg-yellow-100 text-yellow-700">关注</span>
              <span className="text-sm text-slate-700 flex-1">
                三级预警（黄色）：剩余天数 ≤
              </span>
              <input
                type="number"
                className="w-20 input"
                min={1}
                value={localConfig.level3Days}
                onChange={(e) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    level3Days: Number(e.target.value),
                  }))
                }
              />
              <span className="text-sm text-slate-500">天</span>
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <button className="btn-primary" onClick={handleSaveConfig}>
              保存配置
            </button>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-5">
            预警统计
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-red-50 border border-red-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-sm font-medium text-red-700">
                  一级预警
                </span>
              </div>
              <div className="text-2xl font-bold text-red-700">
                {stats.level1.batchCount}
                <span className="text-sm font-normal text-red-600 ml-1">
                  批次
                </span>
              </div>
              <div className="text-sm text-red-600 mt-1">
                涉及 {stats.level1.qtyCount} 支
              </div>
            </div>
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-orange-500" />
                <span className="text-sm font-medium text-orange-700">
                  二级预警
                </span>
              </div>
              <div className="text-2xl font-bold text-orange-700">
                {stats.level2.batchCount}
                <span className="text-sm font-normal text-orange-600 ml-1">
                  批次
                </span>
              </div>
              <div className="text-sm text-orange-600 mt-1">
                涉及 {stats.level2.qtyCount} 支
              </div>
            </div>
            <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-100">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="text-sm font-medium text-yellow-700">
                  三级预警
                </span>
              </div>
              <div className="text-2xl font-bold text-yellow-700">
                {stats.level3.batchCount}
                <span className="text-sm font-normal text-yellow-600 ml-1">
                  批次
                </span>
              </div>
              <div className="text-sm text-yellow-600 mt-1">
                涉及 {stats.level3.qtyCount} 支
              </div>
            </div>
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-gray-400" />
                <span className="text-sm font-medium text-gray-700">
                  已过期
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-700">
                {stats.expired.batchCount}
                <span className="text-sm font-normal text-gray-600 ml-1">
                  批次
                </span>
              </div>
              <div className="text-sm text-gray-600 mt-1">
                涉及 {stats.expired.qtyCount} 支
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {tabs.map((tab) => {
              const count = tabCounts[tab.value]
              const active = activeTab === tab.value
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors',
                    active
                      ? 'bg-white text-primary-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-800'
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      'inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-medium rounded-full',
                      active
                        ? 'bg-primary-100 text-primary-700'
                        : 'bg-slate-200 text-slate-600'
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
          <button className="btn-primary" onClick={handleExportAll}>
            <Download className="w-4 h-4" />
            导出近效期消耗清单
          </button>
        </div>

        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th className="w-1"></th>
                <th>品牌</th>
                <th>产品名称</th>
                <th>规格</th>
                <th>批号</th>
                <th>数量</th>
                <th>单价</th>
                <th>有效期</th>
                <th>剩余天数</th>
                <th>仓库</th>
                <th>供应商</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="text-center py-12 text-slate-400"
                  >
                    暂无预警数据
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.batch.id}>
                    <td className="!py-0 !px-0">
                      <div
                        className={cn(
                          'w-1 h-full min-h-[52px]',
                          levelColors[item.alertLevel]
                        )}
                      />
                    </td>
                    <td>{item.product!.brand}</td>
                    <td className="font-medium text-slate-800">
                      {item.product!.name}
                    </td>
                    <td>{item.product!.spec}</td>
                    <td className="font-mono text-slate-700">
                      {item.batch.batchNo}
                    </td>
                    <td>{item.batch.quantity}</td>
                    <td>¥{item.batch.unitPrice.toLocaleString()}</td>
                    <td>{item.batch.expiryDate}</td>
                    <td>
                      <span
                        className={cn(
                          'badge',
                          getAlertColor(item.alertLevel)
                        )}
                      >
                        {item.daysLeft >= 0
                          ? `${item.daysLeft} 天`
                          : `已过期 ${-item.daysLeft} 天`}
                      </span>
                    </td>
                    <td>{item.batch.warehouse}</td>
                    <td>{item.supplier?.name || '-'}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          className="btn-secondary !px-3 !py-1 text-xs"
                          onClick={() => handleExportSingle(item.batch.id)}
                        >
                          导出消耗清单
                        </button>
                        <button
                          className="btn-ghost !px-3 !py-1 text-xs"
                          onClick={() => handleViewDetail(item.batch.id)}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          查看详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
