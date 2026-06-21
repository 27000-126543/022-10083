import { useState, useMemo } from 'react'
import {
  Download,
  PackageOpen,
  AlertTriangle,
  TrendingDown,
  FileText,
  BarChart3,
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store'
import { formatDateTime, daysBetween, getToday } from '@/utils/date'
import { exportToCSV } from '@/utils/export'
import StatCard from '@/components/common/StatCard'
import type { OutboundType } from '@/types'

type ReportTab = 'monthly' | 'loss' | 'slow' | 'logs'

const tabConfig: Record<ReportTab, { label: string; icon: typeof BarChart3 }> = {
  monthly: { label: '月度库存报表', icon: BarChart3 },
  loss: { label: '损耗统计报表', icon: AlertTriangle },
  slow: { label: '滞销批次分析', icon: TrendingDown },
  logs: { label: '操作日志', icon: FileText },
}

const outboundTypeBadge: Record<OutboundType, { label: string; className: string }> = {
  normal: { label: '正常出库', className: 'bg-blue-100 text-blue-600' },
  split: { label: '拆零', className: 'bg-gray-100 text-gray-600' },
  return: { label: '退回', className: 'bg-orange-100 text-orange-600' },
  damage: { label: '报损', className: 'bg-red-100 text-red-600' },
  transfer: { label: '调拨', className: 'bg-purple-100 text-purple-600' },
}

function TabButton({
  active,
  onClick,
  label,
  icon: Icon,
}: {
  active: boolean
  onClick: () => void
  label: string
  icon: typeof BarChart3
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
        active
          ? 'text-primary-600 border-primary-600'
          : 'text-slate-500 border-transparent hover:text-slate-700 hover:border-slate-300'
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  )
}

export default function Reports() {
  const { batches, products, suppliers, inboundRecords, outboundRecords, stocktakes } =
    useAppStore()

  const [activeTab, setActiveTab] = useState<ReportTab>('monthly')
  const [selectedYear, setSelectedYear] = useState<string>('2026')
  const [selectedBrand, setSelectedBrand] = useState<string>('all')

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand))
    return Array.from(set)
  }, [products])

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  )
  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id, s])),
    [suppliers]
  )

  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => i + 1)
    const filteredBatches = batches.filter((b) => {
      const createdAt = new Date(b.createdAt)
      if (createdAt.getFullYear() !== Number(selectedYear)) return false
      if (selectedBrand !== 'all') {
        const product = productMap.get(b.productId)
        if (!product || product.brand !== selectedBrand) return false
      }
      return true
    })

    const chartData = months.map((month) => {
      const row: Record<string, number | string> = { month: `${month}月` }
      brands.forEach((brand) => {
        let qty = 0
        let amount = 0
        filteredBatches.forEach((b) => {
          const createdAt = new Date(b.createdAt)
          if (createdAt.getMonth() + 1 !== month) return
          const product = productMap.get(b.productId)
          if (!product || product.brand !== brand) return
          qty += b.quantity
          amount += b.quantity * b.unitPrice
        })
        row[`${brand}_qty`] = qty
        row[`${brand}_金额`] = amount
      })
      return row
    })

    const tableData = months.map((month) => {
      const row: Record<string, number | string> = { month: `${month}月` }
      let totalQty = 0
      let totalAmount = 0
      brands.forEach((brand) => {
        let qty = 0
        let amount = 0
        filteredBatches.forEach((b) => {
          const createdAt = new Date(b.createdAt)
          if (createdAt.getMonth() + 1 !== month) return
          const product = productMap.get(b.productId)
          if (!product || product.brand !== brand) return
          qty += b.quantity
          amount += b.quantity * b.unitPrice
        })
        row[`${brand}_数量`] = qty
        row[`${brand}_金额`] = amount
        totalQty += qty
        totalAmount += amount
      })
      row['合计数量'] = totalQty
      row['合计金额'] = totalAmount
      return row
    })

    return { chartData, tableData }
  }, [batches, productMap, brands, selectedYear, selectedBrand])

  const lossData = useMemo(() => {
    const lossRecords = outboundRecords.filter(
      (r) => r.type === 'damage' || r.type === 'return'
    )

    let damageQty = 0
    let damageAmount = 0
    let returnQty = 0
    let returnAmount = 0
    let expiredQty = 0
    let expiredAmount = 0

    const detailList = lossRecords
      .map((r) => {
        const batch = batches.find((b) => b.id === r.batchId)
        const product = batch ? productMap.get(batch.productId) : null
        const unitPrice = batch?.unitPrice || 0
        const amount = r.quantity * unitPrice

        if (r.type === 'damage') {
          damageQty += r.quantity
          damageAmount += amount
        } else if (r.type === 'return') {
          returnQty += r.quantity
          returnAmount += amount
        }

        return {
          ...r,
          productName: product?.name || '-',
          batchNo: batch?.batchNo || '-',
          unitPrice,
          amount,
        }
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    const today = getToday()
    batches.forEach((b) => {
      if (daysBetween(today, b.expiryDate) < 0) {
        expiredQty += b.quantity
        expiredAmount += b.quantity * b.unitPrice
      }
    })

    return {
      damageQty,
      damageAmount,
      returnQty,
      returnAmount,
      expiredQty,
      expiredAmount,
      detailList,
    }
  }, [outboundRecords, batches, productMap])

  const slowMovingData = useMemo(() => {
    const today = getToday()
    const slowBatches = batches
      .map((b) => {
        const age = daysBetween(b.createdAt, today)
        const product = productMap.get(b.productId)
        const supplier = supplierMap.get(b.supplierId)
        const consumedQty = outboundRecords
          .filter((r) => r.batchId === b.id && r.type === 'normal')
          .reduce((acc, r) => acc + r.quantity, 0)
        return {
          ...b,
          age,
          productName: product?.name || '-',
          brand: product?.brand || '-',
          spec: product?.spec || '-',
          supplierName: supplier?.name || '-',
          amount: b.quantity * b.unitPrice,
          isSlow: age > 90 && consumedQty === 0 && b.quantity > 0,
        }
      })
      .filter((b) => b.isSlow)
      .sort((a, b) => b.age - a.age)

    const totalAmount = slowBatches.reduce((acc, b) => acc + b.amount, 0)

    const supplierSummary = suppliers
      .map((s) => {
        const items = slowBatches.filter((b) => b.supplierId === s.id)
        const batchCount = items.length
        const totalQty = items.reduce((acc, b) => acc + b.quantity, 0)
        const totalVal = items.reduce((acc, b) => acc + b.amount, 0)
        return {
          supplierId: s.id,
          supplierName: s.name,
          batchCount,
          totalQty,
          totalVal,
          ratio: totalAmount === 0 ? 0 : Math.round((totalVal / totalAmount) * 100),
        }
      })
      .filter((s) => s.batchCount > 0)
      .sort((a, b) => b.totalVal - a.totalVal)

    return { slowBatches, supplierSummary, totalAmount }
  }, [batches, productMap, supplierMap, suppliers, outboundRecords])

  const operationLogs = useMemo(() => {
    type LogItem = {
      time: string
      type: string
      typeLabel: string
      typeClassName: string
      operator: string
      orderNo: string
      content: string
      remark: string
    }
    const logs: LogItem[] = []

    inboundRecords.forEach((r) => {
      const batch = batches.find((b) => b.id === r.batchId)
      const product = batch ? productMap.get(batch.productId) : null
      logs.push({
        time: r.createdAt,
        type: '入库',
        typeLabel: '入库',
        typeClassName: 'bg-green-100 text-green-600',
        operator: r.operator,
        orderNo: r.id,
        content: `${product?.name || '-'}（${batch?.batchNo || '-'}）入库 ${r.quantity} 支`,
        remark: r.remark || '-',
      })
    })

    outboundRecords.forEach((r) => {
      const batch = batches.find((b) => b.id === r.batchId)
      const product = batch ? productMap.get(batch.productId) : null
      const typeBadge = outboundTypeBadge[r.type]
      logs.push({
        time: r.createdAt,
        type: '出库',
        typeLabel: typeBadge.label,
        typeClassName: typeBadge.className,
        operator: r.operator,
        orderNo: r.id,
        content: `${product?.name || '-'}（${batch?.batchNo || '-'}）出库 ${r.quantity} 支`,
        remark: r.remark || '-',
      })
    })

    stocktakes.forEach((s) => {
      logs.push({
        time: s.createdAt,
        type: '盘点',
        typeLabel: '盘点',
        typeClassName: 'bg-blue-100 text-blue-600',
        operator: s.operator,
        orderNo: s.id,
        content: `创建盘点单「${s.title}」，共 ${s.items.length} 条明细`,
        remark: s.remark || '-',
      })
      if (s.finishedAt) {
        logs.push({
          time: s.finishedAt,
          type: '盘点',
          typeLabel: '盘点完成',
          typeClassName: 'bg-green-100 text-green-600',
          operator: s.operator,
          orderNo: s.id,
          content: `盘点完成「${s.title}」`,
          remark: '-',
        })
      }
    })

    return logs.sort(
      (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()
    )
  }, [inboundRecords, outboundRecords, stocktakes, batches, productMap])

  const handleExportMonthly = () => {
    const headers = [
      { key: 'month', label: '月份' },
      ...brands.flatMap((b) => [
        { key: `${b}_数量`, label: `${b}-数量` },
        { key: `${b}_金额`, label: `${b}-金额` },
      ]),
      { key: '合计数量', label: '合计数量' },
      { key: '合计金额', label: '合计金额' },
    ]
    exportToCSV(monthlyData.tableData, `月度库存报表_${selectedYear}.csv`, headers)
  }

  const chartBrands = selectedBrand === 'all' ? brands : [selectedBrand]
  const brandColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16']

  const renderMonthlyReport = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">年份：</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="select w-32"
            >
              <option value="2024">2024年</option>
              <option value="2025">2025年</option>
              <option value="2026">2026年</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600">品牌：</label>
            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="select w-40"
            >
              <option value="all">全部品牌</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn-primary" onClick={handleExportMonthly}>
          <Download className="h-4 w-4" />
          导出报表
        </button>
      </div>

      <div className="card p-6">
        <h3 className="mb-4 text-base font-semibold text-slate-900">
          {selectedYear}年月度库存金额趋势
        </h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData.chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748B" />
              <YAxis tick={{ fontSize: 12 }} stroke="#64748B" />
              <Tooltip
                formatter={(value: number) => [`¥${value.toLocaleString()}`, '']}
                contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0' }}
              />
              <Legend />
              {chartBrands.map((brand, idx) => (
                <Bar
                  key={brand}
                  dataKey={`${brand}_金额`}
                  name={brand}
                  fill={brandColors[idx % brandColors.length]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <div className="table-container border-0">
          <table className="data-table">
            <thead>
              <tr>
                <th rowSpan={2}>月份</th>
                {brands.map((b) => (
                  <th key={b} colSpan={2} className="text-center">
                    {b}
                  </th>
                ))}
                <th colSpan={2} className="text-center">
                  合计
                </th>
              </tr>
              <tr>
                {brands.map((b) => (
                  <>
                    <th key={`${b}-qty`} className="text-right">
                      数量
                    </th>
                    <th key={`${b}-amt`} className="text-right">
                      金额
                    </th>
                  </>
                ))}
                <th className="text-right">数量</th>
                <th className="text-right">金额</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.tableData.map((row) => (
                <tr key={row.month as string}>
                  <td className="font-medium">{row.month}</td>
                  {brands.map((b) => (
                    <>
                      <td key={`${b}-qty`} className="text-right">
                        {row[`${b}_数量`] as number}
                      </td>
                      <td key={`${b}-amt`} className="text-right">
                        ¥{(row[`${b}_金额`] as number).toLocaleString()}
                      </td>
                    </>
                  ))}
                  <td className="text-right font-medium">{row['合计数量'] as number}</td>
                  <td className="text-right font-medium text-primary-600">
                    ¥{(row['合计金额'] as number).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const renderLossReport = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          title="报损数量 / 金额"
          value={`${lossData.damageQty} 支`}
          icon={<PackageOpen className="h-6 w-6" />}
          color="red"
          trend={`¥${lossData.damageAmount.toLocaleString()}`}
        />
        <StatCard
          title="退回数量 / 金额"
          value={`${lossData.returnQty} 支`}
          icon={<TrendingDown className="h-6 w-6" />}
          color="orange"
          trend={`¥${lossData.returnAmount.toLocaleString()}`}
        />
        <StatCard
          title="过期数量 / 金额"
          value={`${lossData.expiredQty} 支`}
          icon={<AlertTriangle className="h-6 w-6" />}
          color="blue"
          trend={`¥${lossData.expiredAmount.toLocaleString()}`}
        />
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">损耗明细</h3>
        </div>
        <div className="table-container border-0 rounded-none">
          <table className="data-table">
            <thead>
              <tr>
                <th>日期</th>
                <th>类型</th>
                <th>产品</th>
                <th>批号</th>
                <th className="text-right">数量</th>
                <th className="text-right">单价</th>
                <th className="text-right">金额</th>
                <th>原因</th>
                <th>操作人</th>
              </tr>
            </thead>
            <tbody>
              {lossData.detailList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    暂无损耗记录
                  </td>
                </tr>
              ) : (
                lossData.detailList.map((r) => (
                  <tr key={r.id}>
                    <td className="text-slate-600">{formatDateTime(r.createdAt)}</td>
                    <td>
                      <span className={cn('badge', outboundTypeBadge[r.type].className)}>
                        {outboundTypeBadge[r.type].label}
                      </span>
                    </td>
                    <td>{r.productName}</td>
                    <td className="font-mono text-xs">{r.batchNo}</td>
                    <td className="text-right">{r.quantity}</td>
                    <td className="text-right">¥{r.unitPrice.toLocaleString()}</td>
                    <td className="text-right font-medium text-red-600">
                      ¥{r.amount.toLocaleString()}
                    </td>
                    <td className="text-slate-600">{r.remark || '-'}</td>
                    <td>{r.operator}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const renderSlowMoving = () => (
    <div className="space-y-5">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        <AlertTriangle className="mr-2 inline h-4 w-4" />
        说明：入库超过 90 天且未消耗的批次，建议优先使用或联系供应商退换。
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">供应商维度汇总</h3>
        </div>
        <div className="table-container border-0 rounded-none">
          <table className="data-table">
            <thead>
              <tr>
                <th>供应商</th>
                <th className="text-right">滞销售批次</th>
                <th className="text-right">涉及数量</th>
                <th className="text-right">涉及金额</th>
                <th className="text-right">占比</th>
              </tr>
            </thead>
            <tbody>
              {slowMovingData.supplierSummary.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    暂无滞销批次
                  </td>
                </tr>
              ) : (
                slowMovingData.supplierSummary.map((s) => (
                  <tr key={s.supplierId}>
                    <td className="font-medium">{s.supplierName}</td>
                    <td className="text-right">{s.batchCount}</td>
                    <td className="text-right">{s.totalQty}</td>
                    <td className="text-right font-medium text-orange-600">
                      ¥{s.totalVal.toLocaleString()}
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-orange-500"
                            style={{ width: `${s.ratio}%` }}
                          />
                        </div>
                        <span className="text-xs">{s.ratio}%</span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">滞销批次明细</h3>
        </div>
        <div className="table-container border-0 rounded-none">
          <table className="data-table">
            <thead>
              <tr>
                <th>产品</th>
                <th>批号</th>
                <th>供应商</th>
                <th>入库日期</th>
                <th className="text-right">库龄(天)</th>
                <th className="text-right">数量</th>
                <th className="text-right">单价</th>
                <th className="text-right">金额</th>
                <th>仓库</th>
              </tr>
            </thead>
            <tbody>
              {slowMovingData.slowBatches.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    暂无滞销批次
                  </td>
                </tr>
              ) : (
                slowMovingData.slowBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="font-medium">{b.productName}</td>
                    <td className="font-mono text-xs">{b.batchNo}</td>
                    <td>{b.supplierName}</td>
                    <td className="text-slate-600">{formatDateTime(b.createdAt)}</td>
                    <td className="text-right font-medium text-orange-600">{b.age}</td>
                    <td className="text-right">{b.quantity}</td>
                    <td className="text-right">¥{b.unitPrice.toLocaleString()}</td>
                    <td className="text-right font-medium">¥{b.amount.toLocaleString()}</td>
                    <td>{b.warehouse}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  const renderLogs = () => (
    <div className="space-y-5">
      <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
        <FileText className="mr-2 inline h-4 w-4" />
        说明：以下为所有出入库和盘点操作记录，按时间倒序排列。
      </div>

      <div className="card">
        <div className="table-container border-0 rounded-none">
          <table className="data-table">
            <thead>
              <tr>
                <th>时间</th>
                <th>操作类型</th>
                <th>操作人</th>
                <th>关联单号</th>
                <th>操作内容</th>
                <th>备注</th>
              </tr>
            </thead>
            <tbody>
              {operationLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    暂无操作记录
                  </td>
                </tr>
              ) : (
                operationLogs.map((log, idx) => (
                  <tr key={idx}>
                    <td className="text-slate-600 whitespace-nowrap">
                      {formatDateTime(log.time)}
                    </td>
                    <td>
                      <span className={cn('badge', log.typeClassName)}>
                        {log.typeLabel}
                      </span>
                    </td>
                    <td>{log.operator}</td>
                    <td className="font-mono text-xs">{log.orderNo}</td>
                    <td>{log.content}</td>
                    <td className="text-slate-500">{log.remark}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold text-slate-900">报表中心</h1>

      <div className="card">
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-2">
          {(Object.keys(tabConfig) as ReportTab[]).map((key) => {
            const cfg = tabConfig[key]
            return (
              <TabButton
                key={key}
                active={activeTab === key}
                onClick={() => setActiveTab(key)}
                label={cfg.label}
                icon={cfg.icon}
              />
            )
          })}
        </div>
        <div className="p-6">
          {activeTab === 'monthly' && renderMonthlyReport()}
          {activeTab === 'loss' && renderLossReport()}
          {activeTab === 'slow' && renderSlowMoving()}
          {activeTab === 'logs' && renderLogs()}
        </div>
      </div>
    </div>
  )
}
